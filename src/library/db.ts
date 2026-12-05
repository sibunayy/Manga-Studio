import { createStore, get, set, del, values, keys, clear } from 'idb-keyval';
import type { Verdict } from '../curriculum/progression';
import type { ReferenceParams } from '../reference/params';
import type { CameraState } from '../reference/construction';
import type { SessionStep } from '../session/types';

/** An attempt as listed: metadata plus a small thumbnail. The full PNG loads on demand with getAttemptPng. */
export interface Attempt {
  id: string;
  lessonId: string;
  kind: 'drill' | 'payoff';
  verdict?: Verdict;
  startedAt: number;
  finishedAt: number;
  thumb: Blob;
  strokesJson: string;
  reference: ReferenceParams | null;
}

/** What the session saves: the listed fields plus the full-resolution PNG. */
export type NewAttempt = Attempt & { png: Blob };

export interface Draft {
  lessonId: string;
  step: SessionStep;
  strokesJson: string;
  reference: ReferenceParams | null;
  /** The reference angle the user rotated to; absent in drafts saved before this field existed. */
  camera?: CameraState | null;
  /** The id the attempt in progress will be saved under; absent in older drafts. */
  attemptId?: string;
  savedAt: number;
}

export class SaveError extends Error {
  constructor(cause: unknown) {
    super("Couldn't save. Your drawing is still here.");
    this.name = 'SaveError';
    this.cause = cause;
  }
}

type Store = ReturnType<typeof createStore>;
function lazyStore(db: string, name: string): () => Store {
  let store: Store | null = null;
  return () => (store ??= createStore(db, name));
}
const attempts = lazyStore('manga-studio-attempts', 'attempts');
const pngs = lazyStore('manga-studio-pngs', 'pngs');
const drafts = lazyStore('manga-studio-drafts', 'drafts');
const DRAFT_KEY = 'current';

async function guard<T>(op: () => Promise<T>): Promise<T> {
  try {
    return await op();
  } catch (e) {
    throw new SaveError(e);
  }
}

/** Images are stored as raw bytes, because WebKit can refuse Blobs in IndexedDB (private mode and some contexts). */
interface StoredImage { bytes: ArrayBuffer; type: string }
type StoredAttempt = Omit<Attempt, 'thumb'> & { thumb: StoredImage };

const toStored = async (b: Blob): Promise<StoredImage> => ({ bytes: await blobBytes(b), type: b.type || 'image/png' });
const fromStored = (i: StoredImage): Blob => new Blob([i.bytes], { type: i.type });

async function blobBytes(b: Blob): Promise<ArrayBuffer> {
  if (typeof b.arrayBuffer === 'function') return b.arrayBuffer();
  return new Response(b).arrayBuffer();
}

export async function saveAttempt(a: NewAttempt): Promise<void> {
  return guard(async () => {
    const { png, thumb, ...meta } = a;
    await set(a.id, await toStored(png), pngs());
    const stored: StoredAttempt = { ...meta, thumb: await toStored(thumb) };
    await set(a.id, stored, attempts());
  });
}

export async function listAttempts(filter?: { lessonId?: string }): Promise<Attempt[]> {
  const all = (await values<StoredAttempt>(attempts()))
    .filter((a) => !filter?.lessonId || a.lessonId === filter.lessonId)
    .map((a) => ({ ...a, thumb: fromStored(a.thumb) }));
  return all.sort((a, b) => b.finishedAt - a.finishedAt);
}

export async function attemptIds(): Promise<Set<string>> {
  return new Set((await keys(attempts())).map(String));
}

export async function getAttemptPng(id: string): Promise<Blob | null> {
  const i = await get<StoredImage>(id, pngs());
  return i ? fromStored(i) : null;
}

export function saveDraft(d: Draft): Promise<void> {
  return guard(() => set(DRAFT_KEY, d, drafts()));
}

export async function loadDraft(): Promise<Draft | null> {
  return (await get<Draft>(DRAFT_KEY, drafts())) ?? null;
}

export function clearDraft(): Promise<void> {
  return del(DRAFT_KEY, drafts());
}

export async function requestPersistence(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  return navigator.storage.persist();
}

export async function resetLibraryForTests(): Promise<void> {
  await clear(attempts());
  await clear(pngs());
  await clear(drafts());
}
