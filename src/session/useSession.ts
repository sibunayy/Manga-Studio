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
  start(lesson: Lesson, seed?: number): void;
  resume(draft: Draft): boolean;
  setStrokes(s: Stroke[]): void;
  setCamera(c: CameraState): void;
  next(): void;
  check(): void;
  verdict(v: Verdict, png: Blob): Promise<void>;
  finish(png: Blob): Promise<void>;
  persistDraft(): Promise<void>;
}

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const useSession = create<SessionState>((set, get) => {
  async function save(kind: Attempt['kind'], png: Blob, verdict?: Verdict): Promise<boolean> {
    const { lesson, strokes, reference, startedAt } = get();
    if (!lesson) return false;
    set({ saving: true });
    try {
      await saveAttempt({
        id: newId(), lessonId: lesson.id, kind, verdict, startedAt, finishedAt: Date.now(),
        png, strokesJson: serialise(strokes), reference,
      });
      set((st) => ({ error: null, saving: false, savedCount: st.savedCount + 1 }));
      if (get().savedCount === 1) void requestPersistence().catch(() => false);
      return true;
    } catch (e) {
      set({ error: e instanceof SaveError ? e.message : "Couldn't save. Your drawing is still here.", saving: false });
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

    start(lesson, seed = newSeed()) {
      set({
        lesson, step: 'warmup', strokes: [], camera: null, error: null, startedAt: Date.now(),
        reference: lesson.reference === 'none' ? null : generateReference(lesson.reference, seed),
      });
    },

    resume(draft) {
      const lesson = lessonById(draft.lessonId);
      if (!lesson) return false;
      set({ lesson, step: draft.step, strokes: deserialise(draft.strokesJson), reference: draft.reference, camera: null, error: null, startedAt: draft.savedAt });
      return true;
    },

    setStrokes: (strokes) => set({ strokes }),
    setCamera: (camera) => set({ camera }),

    next() {
      const step = transition(get().step, { type: 'NEXT' });
      if (step === 'drill') set({ step, strokes: [], startedAt: Date.now() });
      else set({ step });
    },

    check() {
      set({ step: transition(get().step, { type: 'CHECK' }) });
    },

    async verdict(v, png) {
      const { step, lesson, reference } = get();
      if (step !== 'selfcheck' || !lesson) return;
      if (!(await save('drill', png, v))) return;
      const nextStep = transition(step, { type: 'VERDICT', verdict: v });
      set({
        step: nextStep,
        strokes: [],
        camera: null,
        startedAt: Date.now(),
        reference: v === 'again' && lesson.reference !== 'none' ? generateReference(lesson.reference, newSeed(), reference ?? undefined) : reference,
      });
      await get().persistDraft();
    },

    async finish(png) {
      if (get().step !== 'payoff') return;
      if (!(await save('payoff', png))) return;
      set({ step: transition('payoff', { type: 'FINISH' }), strokes: [] });
      await clearDraft();
    },

    async persistDraft() {
      const { lesson, step, strokes, reference } = get();
      if (!lesson || step === 'done') return;
      try {
        await saveDraft({ lessonId: lesson.id, step, strokesJson: serialise(strokes), reference, savedAt: Date.now() });
      } catch {
        /* a failed draft write is retried on the next autosave */
      }
    },
  };
});
