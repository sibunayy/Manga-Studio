import { attemptIds, getAttemptPng, listAttempts, saveAttempt, type Attempt } from './db';

/**
 * A backup is one JSON file holding every saved attempt, with the images as base64.
 * Drawings live only in this device's IndexedDB, so this is the way to keep a copy or move to a new iPad.
 */
export const BACKUP_FORMAT = 'manga-studio-library';
export const BACKUP_VERSION = 1;
const LAST_BACKUP_KEY = 'manga-studio-last-backup';

interface BackupImage { type: string; data: string }
interface BackupAttempt extends Omit<Attempt, 'thumb'> { thumb: BackupImage; png: BackupImage }
interface BackupFile { format: typeof BACKUP_FORMAT; version: number; exportedAt: number; attempts: BackupAttempt[] }

/** The message is meant to be shown to the person. */
export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

async function bytesOf(b: Blob): Promise<Uint8Array> {
  const buf = typeof b.arrayBuffer === 'function' ? await b.arrayBuffer() : await new Response(b).arrayBuffer();
  return new Uint8Array(buf);
}

function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}

function fromBase64(data: string): Uint8Array<ArrayBuffer> {
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function encode(b: Blob): Promise<BackupImage> {
  return { type: b.type || 'image/png', data: toBase64(await bytesOf(b)) };
}

const decode = (i: BackupImage): Blob => new Blob([fromBase64(i.data)], { type: i.type });

export function backupFilename(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `manga-studio-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

/** Every attempt as one file. The file is assembled from parts, so the whole library is never one string. */
export async function exportLibrary(): Promise<{ blob: Blob; count: number }> {
  const all = await listAttempts();
  const parts: string[] = [`{"format":"${BACKUP_FORMAT}","version":${BACKUP_VERSION},"exportedAt":${Date.now()},"attempts":[`];
  let count = 0;
  for (const a of all) {
    const png = await getAttemptPng(a.id);
    if (!png) continue; // metadata without its picture can't be restored whole
    const { thumb, ...meta } = a;
    const entry: BackupAttempt = { ...meta, thumb: await encode(thumb), png: await encode(png) };
    parts.push((count ? ',' : '') + JSON.stringify(entry));
    count++;
  }
  parts.push(']}');
  return { blob: new Blob(parts, { type: 'application/json' }), count };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isImage = (v: unknown): v is BackupImage => isObj(v) && typeof v.type === 'string' && typeof v.data === 'string';

function validAttempt(v: unknown): v is BackupAttempt {
  return (
    isObj(v) &&
    typeof v.id === 'string' && v.id.length > 0 &&
    typeof v.lessonId === 'string' &&
    (v.kind === 'drill' || v.kind === 'payoff') &&
    (v.verdict === undefined || v.verdict === 'got-it' || v.verdict === 'again') &&
    Number.isFinite(v.startedAt) && Number.isFinite(v.finishedAt) &&
    typeof v.strokesJson === 'string' &&
    (v.reference === null || isObj(v.reference)) &&
    isImage(v.thumb) && isImage(v.png)
  );
}

export interface ImportResult {
  added: number;
  /** Already in the library, so left as they were. */
  existing: number;
  /** Entries that were damaged and could not be read. */
  unreadable: number;
}

/** Merge a backup into the library. Attempts already here are kept as they are, so importing twice changes nothing. */
export async function importLibrary(file: Blob): Promise<ImportResult> {
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new BackupError("That file isn't a Manga Studio backup.");
  }
  if (!isObj(data) || data.format !== BACKUP_FORMAT || !Array.isArray(data.attempts))
    throw new BackupError("That file isn't a Manga Studio backup.");
  if (typeof data.version === 'number' && data.version > BACKUP_VERSION)
    throw new BackupError('That backup was made by a newer version of Manga Studio. Update the app and try again.');

  const have = await attemptIds();
  const result: ImportResult = { added: 0, existing: 0, unreadable: 0 };
  for (const entry of data.attempts as unknown[]) {
    if (!validAttempt(entry)) {
      result.unreadable++;
      continue;
    }
    if (have.has(entry.id)) {
      result.existing++;
      continue;
    }
    let png: Blob, thumb: Blob;
    try {
      png = decode(entry.png);
      thumb = decode(entry.thumb);
    } catch {
      result.unreadable++;
      continue;
    }
    const { png: _png, thumb: _thumb, ...meta } = entry;
    void _png; void _thumb;
    await saveAttempt({ ...meta, png, thumb }); // a SaveError here stops the import with the library intact
    have.add(entry.id);
    result.added++;
  }
  return result;
}

export function lastBackupAt(): number | null {
  try {
    const n = Number(localStorage.getItem(LAST_BACKUP_KEY));
    return n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function markBackedUp(t = Date.now()): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(t));
  } catch {
    // Private mode: the backup still happened, we just can't say when.
  }
}
