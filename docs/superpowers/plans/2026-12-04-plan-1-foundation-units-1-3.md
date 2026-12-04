# Manga Learning App — Plan 1: Foundation + Units 1–3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable iPad web app where you open straight into today's lesson and complete a 15–20 min session for Units 1–3 (Lines, 3D forms, Light and shading). The session runs warm-up → drill against a randomised floating 3D reference → Check overlay → self-check → payoff. Every attempt auto-saves to a library that shows your history, skill progress and a before/after wall.

**Architecture:** A Vite + React single-page PWA. The pure logic (curriculum data, progression, reference generation, overlay geometry, session state machine) lives in plain TypeScript modules with unit tests. The UI is React components over those modules. Drawing uses a 2D `<canvas>` driven by Pointer Events. The reference window is React Three Fiber with `frameloop="demand"`. Attempts persist to IndexedDB.

**Tech Stack:** Vite ~8.4, React ~19.3, TypeScript ~7.0, three ~0.187, @react-three/fiber ~9.8, @react-three/drei ~10.7, zustand ~5.1, idb-keyval ~6.3, vite-plugin-pwa ~2.0, Tailwind CSS v4, Vitest, fake-indexeddb, Playwright (WebKit, iPad viewports). These match the RipplePose repo so viewer code can be shared later.

**Spec:** `docs/superpowers/specs/2026-12-04-manga-app-design.md`

**Later plans (not in this one):** Plan 2 — RipplePose MakeHuman figures, Units 4–6, character payoffs, symmetrical limb proportions. Plan 3 — Units 7–8, tone brush, fill and palette, greyscale/palette Check. Plan 4 — scaffolds that fade (guide lines that get fainter over repeat sessions, from master-instructional-design) and the custom skills `ipad-drawing-canvas` and `manga-fundamentals-curriculum`, written from what Plans 1–3 learn.

## Global Constraints

- Target: Safari on iPad, portrait and landscape; installed to the Home Screen; works offline.
- Pencil draws; fingers navigate. Only `pointerType === 'pen'` creates strokes (a mouse is allowed in dev builds only).
- Tap targets ≥ 44pt.
- Session = one skill, 15–20 min: warm-up (2–3 min) → drill → Check → self-check → payoff → auto-save.
- No points, streaks, XP, scores or grades anywhere.
- No accounts and no backend. Storage is IndexedDB on the device only.
- Every lesson shows a named method and a source link. Lesson text is paraphrased. No copyrighted art or text is bundled.
- No back-to-back repeat of model, camera angle or light direction.
- The 3D reference only re-renders while it is being interacted with.
- Look: Paper studio — warm paper canvas `#F1EFE8`, chrome in warm greys (`#D3D1C7`, `#888780`, `#444441`), a single dark action button `#2C2C2A` with text `#F1EFE8`.
- Layout: landscape = coach panel fixed on the left with the canvas on the right; portrait = coach panel as a collapsible strip along the top. The 3D window floats in both.
- The viewer code lives in `src/reference/` with no imports from session or curriculum code, so it can be swapped with RipplePose's viewer and licensed separately.
- Copy follows sentence case, uses no exclamation marks, and gives verb-first button labels ("Continue", "Check", "Got it", "Again").
- Workflow rule: before Tasks 7 and 9, prototype the screen as a Claude artifact (web-artifacts-builder) and have Nathan try it on the iPad. Port only after he says it feels right.

## Review Focus

1. **Palm or finger resting on the screen while drawing** → must not draw a mark or break the current Pencil stroke. (Task 6)
2. **Rotating the iPad mid-drill** → the drawing stays, positioned and scaled correctly; nothing is cleared. (Task 6)
3. **App closed or killed mid-session** → reopening resumes the same step with the strokes intact. (Task 9)
4. **IndexedDB write fails (quota, private mode)** → the user sees "Couldn't save. Your drawing is still here." and the attempt stays in memory and retries. Nothing is lost silently. (Task 5)
5. **First run with an empty library** → Today shows Unit 1 lesson 1. The before/after wall with a single attempt shows only that attempt, with no empty "before" slot. (Tasks 3, 12)

---

## File Structure

```
src/
  main.tsx, App.tsx                 routing between today | session | map | library
  theme.css                         Tailwind v4 + Paper studio tokens
  curriculum/types.ts               Lesson, Unit, RubricItem types
  curriculum/units.ts               Units 1–3 lesson data
  curriculum/progression.ts         nextLesson(), review scheduling
  reference/params.ts               ReferenceParams type + generateReference()
  reference/rng.ts                  seeded PRNG
  reference/PrimitiveScene.tsx      R3F scene built from params
  reference/ReferenceWindow.tsx     floating drag/resize window, demand frameloop
  reference/construction.ts         construction lines → projected 2D polylines
  canvas/strokes.ts                 Stroke model, width from pressure
  canvas/inputFilter.ts             pen vs touch decisions
  canvas/DrawingCanvas.tsx          pointer capture, coalesced events, DPR, rotation-safe
  check/fitOverlay.ts               fit overlay polylines to the drawing's bounds
  check/CheckOverlay.tsx
  session/machine.ts                session state machine
  session/useSession.ts             zustand store + draft autosave
  session/SessionScreen.tsx, CoachPanel.tsx, AttemptsDrawer.tsx, SelfCheck.tsx
  library/db.ts                     IndexedDB access
  library/selectors.ts              skill map, before/after, history
  library/LibraryScreen.tsx
  today/TodayScreen.tsx
  map/LessonMap.tsx
tests/unit/*.test.ts               Vitest
tests/e2e/*.spec.ts                Playwright (WebKit, iPad Pro 11 portrait + landscape)
```

---

### Task 1: Scaffold, PWA and Paper studio shell

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `playwright.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/theme.css`, `public/icons/*`
- Test: `tests/e2e/shell.spec.ts`

**Interfaces:**
- Produces: `type Route = 'today' | 'session' | 'map' | 'library'`; `useRoute(): [Route, (r: Route) => void]` exported from `src/App.tsx`.

- [ ] **Step 1: Scaffold** a Vite React-TS app with the stack versions above. Add `vite-plugin-pwa` (manifest name "Manga Studio", `display: standalone`, theme `#F1EFE8`, icons 192/512/maskable, precache all build assets). In Playwright, add projects `ipad-portrait` (834×1194) and `ipad-landscape` (1194×834), both on WebKit with `hasTouch: true`.
- [ ] **Step 2: Write failing e2e** `shell.spec.ts`:
  - `test('loads with paper background')`: `body` background computes to `rgb(241, 239, 232)`.
  - `test('manifest is linked and standalone')`: fetching `link[rel=manifest]` returns JSON with `display === 'standalone'`.
  - `test('service worker registers')` (build + preview only): `navigator.serviceWorker.controller` is not null after reload.
- [ ] **Step 3: Run** `npx playwright test shell` → expected FAIL.
- [ ] **Step 4: Implement** `theme.css` (Tailwind v4 `@theme` with the Global Constraints colours as `--color-paper`, `--color-chrome-1..3`, `--color-ink`) and an `App` with the four routes rendering placeholders.
- [ ] **Step 5: Run** `npm run build && npx playwright test shell` → PASS on both projects.
- [ ] **Step 6: Commit** `feat: scaffold PWA shell with Paper studio theme`.

### Task 2: Curriculum data for Units 1–3

**Files:**
- Create: `src/curriculum/types.ts`, `src/curriculum/units.ts`
- Test: `tests/unit/curriculum.test.ts`

**Interfaces:**
- Produces:
```ts
type ReferenceKind = 'none' | 'box' | 'sphere' | 'cylinder' | 'mixed';
interface RubricItem { id: string; text: string }            // 2–3 per lesson
interface Lesson {
  id: string;            // 'u1-l1'
  unit: 1 | 2 | 3;
  order: number;         // order within its unit, from 1
  title: string;         // sentence case
  skill: string;         // short skill name for the skill map
  warmup: string;        // one-line instruction
  steps: [string, string, string, string];   // coach panel steps 1–4
  tip: string;
  payoff: string;        // payoff sketch brief
  method: string;        // e.g. 'Drawabox Lesson 1: ghosting'
  sourceUrl: string;     // https
  reference: ReferenceKind;
  lightRequired: boolean;   // true for Unit 3
  rubric: RubricItem[];
}
const UNITS: { unit: 1|2|3; title: string; lessons: Lesson[] }[];
function allLessons(): Lesson[];       // in curriculum order
function lessonById(id: string): Lesson | undefined;
```

- [ ] **Step 1: Write failing tests:** `ids are unique`; `every lesson has an https sourceUrl and a non-empty method`; `every lesson has 2–3 rubric items`; `allLessons is ordered by unit then order`; `unit 1 lessons use reference 'none' or 'sphere'`; `every unit 3 lesson has lightRequired true`; `no lesson text contains '!'`; `unit titles are 'Lines', '3D forms', 'Light and shading'`.
- [ ] **Step 2: Run** `npx vitest run curriculum` → FAIL.
- [ ] **Step 3: Write the content.** Unit 1 (Lines): ghosted lines, ghosted curves, ellipses, ellipses in planes. Unit 2 (3D forms): boxes, rotated boxes, spheres and contour lines, cylinders, forms combined. Unit 3 (Light and shading): light direction, core and cast shadow, form shading on a sphere, shading combined forms. Paraphrase each method and link the source (Drawabox lesson pages for Units 1–2; a named form-shading source for Unit 3). Payoff briefs ask for a small manga-flavoured sketch that uses the skill (for example "a manga eye made of ellipses"). Before committing, run the learning-design-pillars review on the Unit 1 flow and apply its fixes.
- [ ] **Step 4: Run** tests → PASS.
- [ ] **Step 5: Commit** `feat: add curriculum data for units 1–3`.

### Task 3: Progression engine

**Files:**
- Create: `src/curriculum/progression.ts`
- Test: `tests/unit/progression.test.ts`

**Interfaces:**
- Consumes: `allLessons()`, `Lesson`.
- Produces:
```ts
type Verdict = 'got-it' | 'again';
interface AttemptSummary { lessonId: string; verdict: Verdict; finishedAt: number }
interface NextUp { lesson: Lesson; reason: 'new' | 'again' | 'review' }
function nextLesson(history: AttemptSummary[], now: number): NextUp;
```
Rules: no history → first lesson, `'new'`. Last verdict `'again'` → the same lesson, `'again'`. Otherwise, if a lesson passed ≥ 3 days ago has not been reviewed since and every 4th session is due (count of sessions since the last review ≥ 3) → the oldest such lesson, `'review'`. Otherwise → the first lesson in order with no `'got-it'`, `'new'`. When every lesson is passed → the least recently practised lesson, `'review'`.

- [ ] **Step 1: Write failing tests**, one per rule above, plus `review never picks the lesson just finished` and `completed curriculum returns least recently practised`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: progression with again, new and spaced review`.

### Task 4: Seeded reference generator (no repeats)

**Files:**
- Create: `src/reference/rng.ts`, `src/reference/params.ts`
- Test: `tests/unit/reference-params.test.ts`

**Interfaces:**
- Produces:
```ts
type Vec3 = [number, number, number];
interface Shape { kind: 'box'|'sphere'|'cylinder'; size: Vec3; position: Vec3; rotation: Vec3 }
interface ReferenceParams {
  seed: number;
  shapes: Shape[];              // 1 for single kinds, 2–3 for 'mixed'
  camera: { azimuthDeg: number; elevationDeg: number; distance: number };
  light: { azimuthDeg: number; elevationDeg: number };
}
function mulberry32(seed: number): () => number;
function generateReference(kind: ReferenceKind, seed: number, previous?: ReferenceParams): ReferenceParams;
```
Ranges: camera azimuth 0–360, elevation −30 to 50, distance 4–7. Light azimuth 0–360, elevation 15–75. Box sides 0.6–1.6. "No repeat" means that, compared with `previous`, the camera azimuth differs by ≥ 30°, the light azimuth by ≥ 45°, and the shape sizes differ. Re-roll with `seed + n` until all three hold.

- [ ] **Step 1: Write failing tests:** `same seed gives same params`; `all values within ranges` (over 500 seeds); `consecutive calls with previous never repeat angle, light or size` (over 500 chains); `'mixed' yields 2–3 shapes`; `'none' yields zero shapes`.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat: seeded non-repeating reference generator`.

### Task 5: Library storage

**Files:**
- Create: `src/library/db.ts`
- Test: `tests/unit/db.test.ts` (uses `fake-indexeddb/auto`)

**Interfaces:**
- Consumes: `Verdict`, `ReferenceParams`.
- Produces:
```ts
interface Attempt {
  id: string; lessonId: string; kind: 'drill' | 'payoff';
  verdict?: Verdict; startedAt: number; finishedAt: number;
  png: Blob; strokesJson: string; reference: ReferenceParams | null;
}
interface Draft { lessonId: string; step: SessionStep; strokesJson: string; reference: ReferenceParams | null; savedAt: number }
function saveAttempt(a: Attempt): Promise<void>;
function listAttempts(filter?: { lessonId?: string }): Promise<Attempt[]>;   // newest first
function saveDraft(d: Draft): Promise<void>;
function loadDraft(): Promise<Draft | null>;
function clearDraft(): Promise<void>;
function requestPersistence(): Promise<boolean>;   // navigator.storage.persist()
class SaveError extends Error {}
```
`SessionStep` is defined in Task 9. Import the type only.

- [ ] **Step 1: Write failing tests:** `save then list returns newest first`; `filter by lessonId`; `draft round-trips and clears`; `a failed write rejects with SaveError` (stub `idb-keyval` `set` to throw `QuotaExceededError`).
- [ ] **Step 2–4:** Run → FAIL, implement with `idb-keyval` (one store for attempts keyed by id, one key for the draft), run → PASS.
- [ ] **Step 5: Commit** `feat: on-device attempt library and drafts`.

### Task 6: Drawing canvas

**Files:**
- Create: `src/canvas/strokes.ts`, `src/canvas/inputFilter.ts`, `src/canvas/DrawingCanvas.tsx`
- Test: `tests/unit/strokes.test.ts`, `tests/unit/inputFilter.test.ts`, `tests/e2e/canvas.spec.ts`

**Interfaces:**
- Produces:
```ts
interface Point { x: number; y: number; p: number; t: number }   // x,y in a 0..1 normalised page space
interface Stroke { tool: 'pencil' | 'eraser'; points: Point[] }
function widthFor(p: number, base: number): number;              // p=0→0.35*base, p=1→1.6*base, linear
function serialise(strokes: Stroke[]): string; function deserialise(s: string): Stroke[];
function shouldDraw(e: { pointerType: string }, devMouse: boolean): boolean;
// <DrawingCanvas strokes onStrokesChange tool ghostLayers? /> ; ref exposes toPng(): Promise<Blob>
```
Points are stored normalised to the page's shorter side, so rotation and resize re-render the same drawing without clearing it. Use `getCoalescedEvents()` when it's available. Back the canvas at `devicePixelRatio`. Use `touch-action: none` on the canvas.

- [ ] **Step 1: Write failing unit tests:** `widthFor` endpoints and midpoint; `serialise/deserialise round-trip`; `shouldDraw true for pen, false for touch, mouse only when devMouse`.
- [ ] **Step 2: Write failing e2e** `canvas.spec.ts`: `pen stroke adds one stroke` (dispatch PointerEvents with `pointerType:'pen'`); `touch during a pen stroke neither draws nor ends the pen stroke` (Review Focus 1); `rotating viewport keeps stroke count and normalised points` (switch from 834×1194 to 1194×834; Review Focus 2); `canvas backing width equals css width × devicePixelRatio`.
- [ ] **Step 3: Run** → FAIL. **Step 4: Implement.** **Step 5: Run** → PASS.
- [ ] **Step 6: Commit** `feat: pencil-only drawing canvas, rotation safe`.

### Task 7: Floating 3D reference window

**Pre-step:** Prototype the window as an artifact (web-artifacts-builder) with drag, resize and rotate on the iPad. Nathan approves the feel before you port it.

**Files:**
- Create: `src/reference/PrimitiveScene.tsx`, `src/reference/ReferenceWindow.tsx`
- Test: `tests/unit/windowBounds.test.ts`, `tests/e2e/reference.spec.ts`

**Interfaces:**
- Consumes: `ReferenceParams`.
- Produces: `<ReferenceWindow params={ReferenceParams} onCameraChange?={(c) => void} />`, `function clampRect(r: Rect, viewport: Size, min = 160): Rect` with `interface Rect { x; y; w; h }`, and `window.__refFrames` (dev/test only) counting rendered frames.

Behaviour: drag by the title bar; resize from the bottom-right handle (min 160pt, max 70% of the shorter viewport side); rotate inside with one-finger orbit; the window stays inside the viewport after rotation. Use `<Canvas frameloop="demand">` with matte grey materials, one directional light from `params.light`, and a soft fill light.

- [ ] **Step 1: Write failing tests:** `clampRect keeps the window inside the viewport and at least 160`; e2e `idle window renders no frames for 2s` (`__refFrames` unchanged); `dragging inside the window increases frames`; `window stays visible after orientation change`.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS. Apply the Three.js best-practices skill (dispose geometries, cap DPR at 2).
- [ ] **Step 5: Commit** `feat: floating on-demand 3D reference window`.

### Task 8: Check overlay

**Files:**
- Create: `src/reference/construction.ts`, `src/check/fitOverlay.ts`, `src/check/CheckOverlay.tsx`
- Test: `tests/unit/construction.test.ts`, `tests/unit/fitOverlay.test.ts`

**Interfaces:**
- Consumes: `ReferenceParams`, `Stroke`.
- Produces:
```ts
type Polyline = [number, number][];
function constructionLines(params: ReferenceParams): Polyline[];   // projected with params.camera; box: 12 edges; sphere: silhouette + 2 contour ellipses; cylinder: 2 end ellipses + 2 sides
function fitOverlay(lines: Polyline[], strokes: Stroke[]): Polyline[]; // uniform scale + translate so the overlay bbox matches the drawing bbox (centre and larger side)
// <CheckOverlay lines={Polyline[]} visible /> — dashed #888780 lines over the canvas
```
For Unit 3 lessons the overlay adds a light-direction arrow and a terminator ellipse on each sphere. Mark this as the builder's call per the spec.

- [ ] **Step 1: Write failing tests:** `box gives 12 segments`; `sphere silhouette is a closed polyline`; `fitOverlay centres on the drawing's bbox centre`; `fitOverlay scale matches the drawing's larger side`; `fitOverlay with no strokes returns lines centred on the page`.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat: construction-line check overlay`.

### Task 9: Session flow, coach panel and self-check

**Pre-step:** Prototype the session screen (coach panel in landscape and portrait) as an artifact and get Nathan's approval on the iPad. Run the frontend-design and impeccable passes on the prototype before porting.

**Files:**
- Create: `src/session/machine.ts`, `src/session/useSession.ts`, `src/session/SessionScreen.tsx`, `src/session/CoachPanel.tsx`, `src/session/SelfCheck.tsx`
- Test: `tests/unit/machine.test.ts`, `tests/e2e/session.spec.ts`

**Interfaces:**
- Consumes: `NextUp`, `Lesson`, `generateReference`, `DrawingCanvas`, `ReferenceWindow`, `CheckOverlay`, `saveAttempt`, `saveDraft`, `loadDraft`, `clearDraft`.
- Produces:
```ts
type SessionStep = 'warmup' | 'drill' | 'check' | 'selfcheck' | 'payoff' | 'done';
type SessionEvent = { type: 'NEXT' } | { type: 'CHECK' } | { type: 'VERDICT'; verdict: Verdict } | { type: 'FINISH' };
function transition(step: SessionStep, ev: SessionEvent): SessionStep;
```
Flow: warmup −NEXT→ drill −CHECK→ check −NEXT→ selfcheck −VERDICT again→ drill (with a new reference) | −VERDICT got-it→ payoff −FINISH→ done. Any other event leaves the step unchanged. The drill attempt is saved on VERDICT and the payoff on FINISH. The draft autosaves every 5 s and whenever `visibilitychange` fires with hidden. On mount, if a draft exists, resume it.

The coach panel shows the unit and lesson title, the current step (1–4 ticks), the step text, the tip, the method with its source link, and the 2–3 rubric items during selfcheck. In landscape it is a fixed 280pt left column. In portrait it is a 64pt strip that expands to 50% height when tapped. The self-check screen shows the rubric as a reminder, then the buttons "Got it" and "Again". No scores.

- [ ] **Step 1: Write failing unit tests:** each valid transition; an invalid event is a no-op; `again returns to drill`.
- [ ] **Step 2: Write failing e2e:** `full session saves a drill and a payoff attempt`; `again produces a different reference seed`; `reload mid-drill resumes at drill with strokes` (Review Focus 3); `save failure shows "Couldn't save. Your drawing is still here." and keeps strokes` (Review Focus 4); `coach panel is a left column in landscape and a top strip in portrait`; `all buttons ≥ 44px`.
- [ ] **Step 3–5:** Run → FAIL, implement, run → PASS.
- [ ] **Step 6: Commit** `feat: session flow with coach panel and self-check`.

### Task 10: Attempts drawer

**Files:**
- Create: `src/session/AttemptsDrawer.tsx`
- Modify: `src/session/SessionScreen.tsx` (mount the drawer; pass `ghostLayers` to the canvas)
- Test: `tests/e2e/attempts.spec.ts`

**Interfaces:**
- Consumes: `listAttempts({ lessonId })`, `deserialise`, `DrawingCanvas` `ghostLayers?: Stroke[][]`.
- Produces: `<AttemptsDrawer lessonId onGhost={(strokes: Stroke[] | null) => void} />`

Behaviour: a small "Past tries (n)" tab on the canvas edge opens a horizontal strip of thumbnails, newest first. Tapping a thumbnail shows it at 20% opacity as a ghost layer. Tapping it again hides the ghost. The drawer is hidden when n = 0.

- [ ] **Step 1: Write failing e2e:** `tab hidden with no past tries`; `shows count and thumbnails newest first`; `tapping a thumbnail toggles the ghost layer`.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat: attempts drawer with ghost layer`.

### Task 11: Today screen and lesson map

**Files:**
- Create: `src/today/TodayScreen.tsx`, `src/map/LessonMap.tsx`
- Test: `tests/e2e/today.spec.ts`

**Interfaces:**
- Consumes: `nextLesson`, `listAttempts`, `UNITS`, `useRoute`.

Today shows one large primary button ("Continue: {lesson.title}"). The label "Review" or "Try again" is added when the reason is `'review'` or `'again'`. Small secondary links lead to the map and the library. The lesson map lists the units with their lessons, each marked not started / practised / got it. A lesson's state is never shown as a number score. Tapping a lesson starts it.

- [ ] **Step 1: Write failing e2e:** `first run shows "Continue: Ghosted lines"` (Review Focus 5); `after got-it on u1-l1 shows the next lesson`; `after again shows "Try again"`; `map tap starts that lesson`.
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.
- [ ] **Step 5: Commit** `feat: today screen and lesson map`.

### Task 12: Library: history, skill map, before/after

**Files:**
- Create: `src/library/selectors.ts`, `src/library/LibraryScreen.tsx`
- Test: `tests/unit/selectors.test.ts`, `tests/e2e/library.spec.ts`

**Interfaces:**
- Consumes: `Attempt`, `allLessons`.
- Produces:
```ts
interface SkillStat { skill: string; sessions: number; lastPractised: number | null; gotIt: boolean }
function skillMap(attempts: Attempt[]): SkillStat[];                         // one per distinct Lesson.skill, curriculum order
function beforeAfter(attempts: Attempt[]): { skill: string; first: Attempt; latest: Attempt | null }[]; // latest null when only one drill attempt
function historyByDay(attempts: Attempt[]): { day: string; attempts: Attempt[] }[]; // ISO date, newest first
```
The screen has three sections: Before and after (pairs side by side, single shown alone), Skills (sessions count and "last practised N days ago"), and History (by day, thumbnails).

- [ ] **Step 1: Write failing unit tests:** `skillMap counts sessions per skill`; `beforeAfter returns latest null with one attempt` (Review Focus 5); `historyByDay groups and sorts newest first`; `payoff attempts excluded from beforeAfter`.
- [ ] **Step 2: Write failing e2e:** `empty library shows "Your drawings will appear here after your first session."`; `after two sessions shows a before/after pair`.
- [ ] **Step 3–5:** Run → FAIL, implement, run → PASS.
- [ ] **Step 6: Commit** `feat: library with history, skill map and before/after`.

### Task 13: Install, persistence and full verification

**Files:**
- Modify: `src/main.tsx` (call `requestPersistence()` once after the first saved attempt; show an install hint on first launch in Safari when not standalone: "Add to Home Screen to keep your drawings safe.")
- Test: `tests/e2e/install.spec.ts`

- [ ] **Step 1: Write failing e2e:** `install hint shows when not standalone and hides after dismiss`; `install hint never shows in standalone mode` (emulate `display-mode: standalone`).
- [ ] **Step 2–4:** Run → FAIL, implement, run → PASS.
- [ ] **Step 5: Full suite:** `npm run typecheck && npx vitest run && npm run build && npx playwright test` → all green on both iPad projects.
- [ ] **Step 6: Device check (Nathan):** install from Safari on the iPad, go offline, and complete a full session in each orientation. Confirm no Pencil lag while the 3D window is open, and that the library survives closing the app.
- [ ] **Step 7: Commit** `feat: install hint and storage persistence`.
