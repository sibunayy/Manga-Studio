import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as db from '../../src/library/db';
import { useSession } from '../../src/session/useSession';
import { lessonById } from '../../src/curriculum/units';

vi.mock('../../src/library/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../src/library/db')>();
  return { ...real, saveDraft: vi.fn(real.saveDraft) };
});

const images = () =>
  new Promise<{ png: Blob; thumb: Blob }>((r) => setTimeout(() => r({ png: new Blob(['p']), thumb: new Blob(['t']) }), 30));

beforeEach(async () => {
  await db.resetLibraryForTests();
  useSession.setState({ error: null, saving: false, draftFailures: 0 });
  useSession.getState().start(lessonById('u2-l1')!, 1);
  useSession.setState({ step: 'selfcheck' });
});

describe('session store review fixes', () => {
  it('a double tap on a verdict saves only one attempt', async () => {
    const s = useSession.getState();
    await Promise.all([s.verdict('got-it', images), s.verdict('got-it', images)]);
    expect((await db.listAttempts()).length).toBe(1);
    expect(useSession.getState().step).toBe('payoff');
  });

  it('a double tap on finish saves only one payoff', async () => {
    useSession.setState({ step: 'payoff' });
    const s = useSession.getState();
    await Promise.all([s.finish(images), s.finish(images)]);
    expect((await db.listAttempts()).length).toBe(1);
  });

  it('two failed draft saves in a row surface the save error', async () => {
    vi.mocked(db.saveDraft).mockRejectedValue(new db.SaveError(new Error('full')));
    await useSession.getState().persistDraft();
    expect(useSession.getState().error).toBeNull();
    await useSession.getState().persistDraft();
    expect(useSession.getState().error).toBe("Couldn't save. Your drawing is still here.");
    vi.mocked(db.saveDraft).mockReset();
  });

  it('setStrokes persists the draft straight away', async () => {
    vi.mocked(db.saveDraft).mockClear();
    useSession.getState().setStrokes([{ tool: 'pencil', points: [{ x: 0, y: 0, p: 0.5, t: 0 }] }]);
    await new Promise((r) => setTimeout(r, 10));
    expect(db.saveDraft).toHaveBeenCalled();
  });

  it('the rotated reference angle is saved with the draft and comes back on resume', async () => {
    const camera = { azimuthDeg: 123, elevationDeg: 21, distance: 5.5 };
    useSession.getState().setCamera(camera);
    await useSession.getState().persistDraft();
    const draft = (await db.loadDraft())!;
    expect(draft.camera).toEqual(camera);
    useSession.getState().start(lessonById('u2-l1')!, 2);
    expect(useSession.getState().camera).toBeNull();
    expect(useSession.getState().resume(draft)).toBe(true);
    expect(useSession.getState().camera).toEqual(camera);
  });

  it('a draft saved before camera was stored resumes at the generated angle', () => {
    const { lesson, reference } = useSession.getState();
    useSession.getState().resume({ lessonId: lesson!.id, step: 'drill', strokesJson: '[]', reference, savedAt: 1 });
    expect(useSession.getState().camera).toBeNull();
  });
});
