import { create } from 'zustand';
import type { Lesson } from '../curriculum/types';
import type { Verdict } from '../curriculum/progression';
import { lessonById } from '../curriculum/units';
import { generateReference, type ReferenceParams } from '../reference/params';
import type { CameraState } from '../reference/construction';
import { deserialise, serialise, type Stroke } from '../canvas/strokes';
import { clearDraft, requestPersistence, saveAttempt, saveDraft, SaveError, type Attempt, type Draft } from '../library/db';
import { transition } from './machine';
import type { SessionStep } from './types';

interface SessionState {
  lesson: Lesson | null;
  step: SessionStep;
  strokes: Stroke[];
  reference: ReferenceParams | null;
  camera: CameraState | null;
  startedAt: number;
  error: string | null;
  saving: boolean;
  savedCount: number;
  draftFailures: number;
  /** The id the next attempt will be saved under. Kept in the draft, so saving twice after a kill overwrites instead of duplicating. */
  attemptId: string;
  start(lesson: Lesson, seed?: number): void;
  resume(draft: Draft): boolean;
  setStrokes(s: Stroke[]): void;
  setCamera(c: CameraState): void;
  /** Replace the reference in place, for edits to the same reference such as the mannequin's proportions. */
  setReference(r: ReferenceParams): void;
  next(): void;
  check(): void;
  verdict(v: Verdict, images: () => Promise<Images>): Promise<void>;
  finish(images: () => Promise<Images>): Promise<void>;
  persistDraft(): Promise<void>;
  /** Resolves once any save in flight has settled. False if that save failed. */
  whenSaved(): Promise<boolean>;
}

export interface Images {
  png: Blob;
  thumb: Blob;
}

const SAVE_ERROR = "Couldn't save. Your drawing is still here.";

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const useSession = create<SessionState>((set, get) => {
  let inflight: Promise<boolean> | null = null;
  /** Run a save, remembering it so Close can wait for it. */
  function track(run: () => Promise<boolean>): Promise<boolean> {
    const p = run().finally(() => {
      if (inflight === p) inflight = null;
    });
    inflight = p;
    return p;
  }

  /** Caller must have set saving=true synchronously before calling. */
  async function save(kind: Attempt['kind'], images: () => Promise<Images>, verdict?: Verdict): Promise<boolean> {
    const { lesson, strokes, reference, startedAt } = get();
    if (!lesson) return false;
    try {
      const { png, thumb } = await images();
      await saveAttempt({
        id: get().attemptId, lessonId: lesson.id, kind, verdict, startedAt, finishedAt: Date.now(),
        png, thumb, strokesJson: serialise(strokes), reference,
      });
      set((st) => ({ error: null, saving: false, savedCount: st.savedCount + 1 }));
      if (get().savedCount === 1) void requestPersistence().catch(() => false);
      return true;
    } catch (e) {
      set({ error: e instanceof SaveError ? e.message : SAVE_ERROR, saving: false });
      return false;
    }
  }

  return {
    lesson: null,
    step: 'warmup',
    strokes: [],
    reference: null,
    camera: null,
    startedAt: 0,
    error: null,
    saving: false,
    savedCount: 0,
    draftFailures: 0,
    attemptId: newId(),

    start(lesson, seed = newSeed()) {
      set({
        lesson, step: 'warmup', strokes: [], camera: null, error: null, startedAt: Date.now(), attemptId: newId(),
        reference: lesson.reference === 'none' ? null : generateReference(lesson.reference, seed),
      });
    },

    resume(draft) {
      const lesson = lessonById(draft.lessonId);
      if (!lesson) return false;
      set({ lesson, step: draft.step, strokes: deserialise(draft.strokesJson), reference: draft.reference, camera: draft.camera ?? null, error: null, startedAt: draft.savedAt, attemptId: draft.attemptId ?? newId() });
      return true;
    },

    setStrokes(strokes) {
      set({ strokes });
      void get().persistDraft();
    },
    setCamera: (camera) => set({ camera }),
    setReference: (reference) => set({ reference }),

    next() {
      const step = transition(get().step, { type: 'NEXT' });
      if (step === 'drill') set({ step, strokes: [], startedAt: Date.now() });
      else set({ step });
    },

    check() {
      set({ step: transition(get().step, { type: 'CHECK' }) });
    },

    async verdict(v, images) {
      const { step, lesson, reference, saving } = get();
      if (step !== 'selfcheck' || !lesson || saving) return;
      set({ saving: true });
      await track(async () => {
        if (!(await save('drill', images, v))) return false;
        const nextStep = transition(step, { type: 'VERDICT', verdict: v });
        const fresh = v === 'again' && lesson.reference !== 'none';
        set({
          step: nextStep,
          strokes: [],
          attemptId: newId(),
          // The reference window keeps its angle unless a new reference replaces it.
          camera: fresh ? null : get().camera,
          startedAt: Date.now(),
          reference: fresh ? generateReference(lesson.reference, newSeed(), reference ?? undefined) : reference,
        });
        await get().persistDraft();
        return true;
      });
    },

    async finish(images) {
      if (get().step !== 'payoff' || get().saving) return;
      set({ saving: true });
      await track(async () => {
        if (!(await save('payoff', images))) return false;
        set({ step: transition('payoff', { type: 'FINISH' }), strokes: [] });
        await clearDraft().catch(() => undefined);
        return true;
      });
    },

    whenSaved: () => inflight ?? Promise.resolve(true),

    async persistDraft() {
      const { lesson, step, strokes, reference, camera, attemptId } = get();
      if (!lesson || step === 'done') return;
      try {
        await saveDraft({ lessonId: lesson.id, step, strokesJson: serialise(strokes), reference, camera, attemptId, savedAt: Date.now() });
        if (get().draftFailures) set({ draftFailures: 0 });
      } catch {
        const n = get().draftFailures + 1;
        set(n >= 2 ? { draftFailures: n, error: SAVE_ERROR } : { draftFailures: n });
      }
    },
  };
});
