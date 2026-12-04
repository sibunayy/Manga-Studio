import { createStore, get, set, del, values, clear } from 'idb-keyval';
import type { Verdict } from '../curriculum/progression';
import type { ReferenceParams } from '../reference/params';
import type { SessionStep } from '../session/types';

export interface Attempt {
  id: string;
  lessonId: string;
  kind: 'drill' | 'payoff';
  verdict?: Verdict;
  startedAt: number;
  finishedAt: number;
  png: Blob;
  strokesJson: string;
  reference: ReferenceParams | null;
}

export interface Draft {
  lessonId: string;
  step: SessionStep;
  strokesJson: string;
  reference: ReferenceParams | null;
  savedAt: number;
}

export class SaveError extends Error {
  constructor(cause: unknown) {
    super("Couldn't save. Your drawing is still here.");
    this.name = 'SaveError';
    this.cause = cause;
  }
}

const attempts = () => createStore('manga-studio-attempts', 'attempts');
const drafts = () => createStore('manga-studio-drafts', 'drafts');
const DRAFT_KEY = 'current';

async function guard<T>(op: () => Promise<T>): Promise<T> {
  try {
    return await op();
  } catch (e) {
    throw new SaveError(e);
  }
}

/** Stored shape: the PNG as raw bytes, because WebKit can refuse Blobs in IndexedDB (private mode and some contexts). */
type StoredAttempt = Omit<Attempt, 'png'> & { png: ArrayBuffer; pngType: string };

async function blobBytes(b: Blob): Promise<ArrayBuffer> {
  if (typeof b.arrayBuffer === 'function') return b.arrayBuffer();
  return new Response(b).arrayBuffer();
}

export async function saveAttempt(a: Attempt): Promise<void> {
  return guard(async () => {
    const stored: StoredAttempt = { ...a, png: await blobBytes(a.png), pngType: a.png.type || 'image/png' };
    await set(a.id, stored, attempts());
  });
}

export async function listAttempts(filter?: { lessonId?: string }): Promise<Attempt[]> {
  const all = (await values<StoredAttempt>(attempts()))
    .filter((a) => !filter?.lessonId || a.lessonId === filter.lessonId)
    .map(({ pngType, ...a }) => ({ ...a, png: new Blob([a.png], { type: pngType }) }));
  return all.sort((a, b) => b.finishedAt - a.finishedAt);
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
  await clear(drafts());
}
