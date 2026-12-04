import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as idb from 'idb-keyval';

vi.mock('idb-keyval', async (importOriginal) => {
  const real = await importOriginal<typeof import('idb-keyval')>();
  return { ...real, set: vi.fn(real.set) };
});
import { saveAttempt, listAttempts, saveDraft, loadDraft, clearDraft, SaveError, resetLibraryForTests, type Attempt } from '../../src/library/db';

const attempt = (id: string, lessonId: string, finishedAt: number): Attempt => ({
  id, lessonId, kind: 'drill', verdict: 'got-it', startedAt: finishedAt - 1000, finishedAt,
  png: new Blob(['x'], { type: 'image/png' }), strokesJson: '[]', reference: null,
});

beforeEach(async () => {
  await resetLibraryForTests();
});

describe('library db', () => {
  it('save then list returns newest first', async () => {
    await saveAttempt(attempt('a', 'u1-l1', 1));
    await saveAttempt(attempt('b', 'u1-l1', 3));
    await saveAttempt(attempt('c', 'u1-l2', 2));
    expect((await listAttempts()).map((a) => a.id)).toEqual(['b', 'c', 'a']);
  });

  it('filter by lessonId', async () => {
    await saveAttempt(attempt('a', 'u1-l1', 1));
    await saveAttempt(attempt('c', 'u1-l2', 2));
    expect((await listAttempts({ lessonId: 'u1-l2' })).map((a) => a.id)).toEqual(['c']);
  });

  it('draft round-trips and clears', async () => {
    const d = { lessonId: 'u1-l1', step: 'drill' as const, strokesJson: '[1]', reference: null, savedAt: 5 };
    await saveDraft(d);
    expect(await loadDraft()).toEqual(d);
    await clearDraft();
    expect(await loadDraft()).toBeNull();
  });

  it('a failed write rejects with SaveError', async () => {
    vi.mocked(idb.set).mockRejectedValueOnce(new DOMException('full', 'QuotaExceededError'));
    await expect(saveAttempt(attempt('z', 'u1-l1', 1))).rejects.toBeInstanceOf(SaveError);
  });
});

describe('png storage', () => {
  it('png round-trips as a Blob with the same bytes and type', async () => {
    const a = attempt('p', 'u1-l1', 1);
    a.png = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
    await saveAttempt(a);
    const [back] = await listAttempts();
    expect(back.png.type).toBe('image/png');
    expect([...new Uint8Array(await back.png.arrayBuffer())]).toEqual([1, 2, 3]);
  });
});
