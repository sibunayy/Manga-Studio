import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { saveAttempt, listAttempts, getAttemptPng, resetLibraryForTests, type NewAttempt } from '../../src/library/db';
import { BackupError, backupFilename, exportLibrary, importLibrary } from '../../src/library/backup';

const bytes = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 7) % 256);
const attempt = (id: string, finishedAt: number, extra: Partial<NewAttempt> = {}): NewAttempt => ({
  id, lessonId: 'u1-l1', kind: 'drill', verdict: 'got-it', startedAt: finishedAt - 1000, finishedAt,
  png: new Blob([bytes(70_000)], { type: 'image/png' }), thumb: new Blob([bytes(300)], { type: 'image/png' }),
  strokesJson: '[{"tool":"pencil"}]', reference: null, ...extra,
});
const bytesOf = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

beforeEach(async () => {
  await resetLibraryForTests();
});

describe('library backup', () => {
  it('exports and restores every attempt, images byte for byte', async () => {
    await saveAttempt(attempt('a', 1000));
    await saveAttempt(attempt('b', 2000, { kind: 'payoff', verdict: undefined, reference: { kind: 'box' } as never }));
    const { blob, count } = await exportLibrary();
    expect(count).toBe(2);

    await resetLibraryForTests();
    const r = await importLibrary(blob);
    expect(r).toEqual({ added: 2, existing: 0, unreadable: 0 });

    const back = await listAttempts();
    expect(back.map((a) => a.id)).toEqual(['b', 'a']);
    expect(back[0].kind).toBe('payoff');
    expect(back[0].reference).toEqual({ kind: 'box' });
    expect(back[1].strokesJson).toBe('[{"tool":"pencil"}]');
    expect(await bytesOf((await getAttemptPng('a'))!)).toEqual(bytes(70_000));
    expect(await bytesOf(back[1].thumb)).toEqual(bytes(300));
  });

  it('importing the same backup twice adds nothing the second time', async () => {
    await saveAttempt(attempt('a', 1000));
    const { blob } = await exportLibrary();
    expect(await importLibrary(blob)).toEqual({ added: 0, existing: 1, unreadable: 0 });
    expect((await listAttempts()).length).toBe(1);
  });

  it('merges into a library that already has other drawings', async () => {
    await saveAttempt(attempt('a', 1000));
    const { blob } = await exportLibrary();
    await resetLibraryForTests();
    await saveAttempt(attempt('z', 5000));
    expect((await importLibrary(blob)).added).toBe(1);
    expect((await listAttempts()).map((a) => a.id)).toEqual(['z', 'a']);
  });

  it('an empty library exports an empty, valid backup', async () => {
    const { blob, count } = await exportLibrary();
    expect(count).toBe(0);
    expect(await importLibrary(blob)).toEqual({ added: 0, existing: 0, unreadable: 0 });
  });

  it('refuses a file that is not a backup, and changes nothing', async () => {
    await saveAttempt(attempt('a', 1000));
    for (const text of ['not json', '{"hello":1}', '[]', '{"format":"other","attempts":[]}']) {
      await expect(importLibrary(new Blob([text]))).rejects.toBeInstanceOf(BackupError);
    }
    expect((await listAttempts()).length).toBe(1);
  });

  it('refuses a backup from a newer version', async () => {
    const file = new Blob([JSON.stringify({ format: 'manga-studio-library', version: 99, attempts: [] })]);
    await expect(importLibrary(file)).rejects.toThrow(/newer version/);
  });

  it('skips damaged entries and still restores the rest', async () => {
    await saveAttempt(attempt('a', 1000));
    const good = JSON.parse(await (await exportLibrary()).blob.text());
    await resetLibraryForTests();
    const bad = [{ id: 'x' }, null, 'junk', { ...good.attempts[0], id: 'y', kind: 'sketch' }];
    const file = new Blob([JSON.stringify({ ...good, attempts: [...bad, ...good.attempts] })]);
    expect(await importLibrary(file)).toEqual({ added: 1, existing: 0, unreadable: 4 });
    expect((await listAttempts()).map((a) => a.id)).toEqual(['a']);
  });

  it('names the file by local date', () => {
    expect(backupFilename(new Date(2026, 11, 5))).toBe('manga-studio-backup-2026-12-05.json');
  });
});
