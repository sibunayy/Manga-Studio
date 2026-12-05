import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import type { AddressInfo } from 'node:net';
import { test, expect, type Page } from '@playwright/test';
import { penStroke } from './helpers';

const CANVAS = '[data-testid=drawing-canvas]';
const DIST = join(process.cwd(), 'dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
};

/** Serves the built app on a spare port, so the test can stop it and leave the browser with a dead network. */
async function serveDist(): Promise<{ url: string; server: Server }> {
  const server = createServer(async (req, res) => {
    const asked = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
    const path = asked.endsWith('/') ? `${asked}index.html` : asked;
    try {
      const body = await readFile(join(DIST, path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, server };
}

// context.setOffline() makes WebKit fail the navigation before the service worker sees it, which is not what
// an iPad does, so the test really stops the server instead.
async function goOffline(page: Page) {
  const { url, server } = await serveDist();
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // the first load is not controlled yet
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  await page.reload();
}

// The studio is a PWA used away from wifi: once the service worker has taken control,
// a cold reload with no network must still start a lesson, draw, and open the lazy chunks.
test('works offline after the first visit', async ({ page }) => {
  await goOffline(page);
  await expect(page.getByRole('button', { name: /^Continue: / })).toBeVisible();

  // The session screen is a lazy chunk: it must come from the precache.
  await page.getByRole('button', { name: /^Continue: / }).click();
  await page.getByRole('button', { name: 'Start drill' }).click();
  await penStroke(page, CANVAS, 150, 300, 350, 420);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();

  // Attempts live in IndexedDB, so the library works offline too.
  await page.getByRole('button', { name: 'Close session' }).click();
  await page.getByRole('navigation', { name: 'Studio' }).getByRole('button', { name: 'Library' }).click();
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible();
});

test('the 3D reference window loads offline', async ({ page }) => {
  await goOffline(page);
  await page.getByRole('button', { name: 'Path' }).click();
  await page.getByRole('button', { name: /^Boxes/ }).click();
  await page.getByRole('button', { name: 'Start Boxes' }).click();
  await expect(page.locator('[data-testid=reference-view] canvas')).toBeVisible();
});
