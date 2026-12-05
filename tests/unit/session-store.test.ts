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

  it('whenSaved waits for a verdict save and reports success', async () => {
    const s = useSession.getState();
    const pending = s.verdict('again', images);
    const waited = useSession.getState().whenSaved();
    let settled = false;
    void waited.then(() => (settled = true));
    await new Promise((r) => setTimeout(r, 5));
    expect(settled).toBe(false); // the images are still rendering
    expect(await waited).toBe(true);
    await pending;
    expect((await db.listAttempts()).length).toBe(1);
    expect(await useSession.getState().whenSaved()).toBe(true);
  });

  it('whenSaved reports a failed save, and the drawing is still there', async () => {
    useSession.getState().setStrokes([{ tool: 'pencil', points: [{ x: 0, y: 0, p: 0.5, t: 0 }] }]);
    const broken = () => Promise.reject(new Error('canvas gone'));
    const pending = useSession.getState().verdict('got-it', broken);
    expect(await useSession.getState().whenSaved()).toBe(false);
    await pending;
    expect(useSession.getState().strokes.length).toBe(1);
    expect(useSession.getState().step).toBe('selfcheck');
    expect(useSession.getState().error).toBeTruthy();
  });

  it('a draft resumed after the app was killed mid-verdict saves over its attempt, not a second one', async () => {
    useSession.getState().setStrokes([{ tool: 'pencil', points: [{ x: 0, y: 0, p: 0.5, t: 0 }] }]);
    await useSession.getState().persistDraft();
    const draft = (await db.loadDraft())!; // what was on disk when the app was killed
    expect(draft.attemptId).toBeTruthy();

    await useSession.getState().verdict('got-it', images); // the attempt landed, the draft update did not
    expect((await db.listAttempts()).length).toBe(1);

    expect(useSession.getState().resume(draft)).toBe(true);
    await useSession.getState().verdict('got-it', images);
    expect((await db.listAttempts()).length).toBe(1);
  });

  it('each new attempt gets its own id', async () => {
    const first = useSession.getState().attemptId;
    await useSession.getState().verdict('again', images);
    expect(useSession.getState().attemptId).not.toBe(first);
    useSession.setState({ step: 'selfcheck' });
    await useSession.getState().verdict('again', images);
    expect((await db.listAttempts()).length).toBe(2);
  });

  it('a draft from before attempt ids existed still resumes', () => {
    const { lesson, reference } = useSession.getState();
    useSession.getState().resume({ lessonId: lesson!.id, step: 'drill', strokesJson: '[]', reference, savedAt: 1 });
    expect(useSession.getState().attemptId).toBeTruthy();
  });
});
