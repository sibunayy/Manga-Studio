# Manga learning app: design

## Intent and why
An iPad web app that teaches a complete beginner to draw manga, from basic marks to colour, with every reference already loaded beside the canvas. First user: Nathan, who has ADHD, skips fundamentals and quits when he has to switch apps to hunt for references. The app removes that switching and decides what to practise next. Also for anyone who struggles to find accurate information or a starting point.

## Goals, non-goals, anti-goals
Goals: 15–20 min sessions, one skill each: warm-up → drill → manga payoff sketch using it. References preloaded for every task, so you never leave the canvas. Teaching accuracy: every lesson is based on a named, proven method and cites its source. Engaging without game mechanics: visible progress, variety, a smooth drawing feel.
Non-goals for v1: points, streaks or XP; importing drawings from other apps (everything is drawn in-app); accounts or cloud sync; panels and storytelling; styles other than general modern manga.
Anti-goals: repeated or stale models, angles or lighting; too little variety in references; progress that's hard to see or track.

## Core session loop and screens
1. Open: a Today screen with one big Continue button for the next lesson. The lesson map and library are small, secondary links.
2. Warm-up (2–3 min): line or ellipse practice tied to today's skill.
3. Drill: the main exercise, with a randomised, preloaded 3D reference.
4. Check: the model's construction lines snap over your drawing so you can compare them yourself. No score.
5. Payoff: a short manga sketch using the skill, on a different character or angle each day.
6. Save: everything saves to the library automatically and the next lesson is queued.
Screens: Today, Drill/Payoff, Lesson map, Library. Each has a portrait and a landscape layout.

## Curriculum v1
1 Lines (Drawabox Lesson 1: confident marks, ghosting, ellipses). 2 3D forms (Drawabox construction). 3 Light and shading on forms. 4 Manga construction (Loomis head adapted to manga, body as stacked forms). 5 Proportion (general modern manga, about 7 heads tall). 6 Gesture and pose (line of action, then construct over a posed mannequin). 7 Value (value scales, screentone-style values). 8 Colour (harmony, cel shading). Principle: deliberate, goal-directed practice with feedback.

## 3D references, feedback, library and progress
Hybrid references: generated models built from simple parts for every unit except 6, with proportions, camera and light randomised per drill. Unit 6 uses posable mannequins reused from the RipplePose viewer, with random pose, angle and light. The model sits in a floating window you can drag, resize and rotate. It only redraws while you're rotating it, so Pencil strokes never lag.
Feedback: overlay compare only. No scores.
Library: every drill and payoff auto-saves with date, unit, skill and reference settings. Includes a before/after wall (first vs latest per skill), a skill map (sessions done, last practised) and a drill history timeline. Stored on the iPad only, with no account.

## Look and layout
Paper studio style: warm paper canvas, quiet warm-grey chrome, one dark Check button. Landscape: a fixed coach panel on the left (current step, one-line tip, method source, step ticks 1–4) with the canvas on the right. Portrait: the coach panel collapses to a strip along the top that you tap to expand. The 3D window floats in both orientations. Draw with the Pencil, navigate with fingers, tap targets at least 44pt.

## Constraints and tech
An installable web app (PWA) for iPad Safari, built with Claude Code. The owner can't code. Pencil input via Pointer Events (pressure and tilt). Installed to the Home Screen and works offline; installing also protects storage from Safari's roughly 7-day eviction (to be verified on a device). Three.js, reusing the RipplePose viewer, performance first. Storage in IndexedDB, no backend. No copyrighted manga art bundled.

## Approaches
Fully generated models (varied, but too simple for poses), a curated model library (finite and goes stale: rejected), or a hybrid (chosen).

## Left to the builder
Lesson count per unit and drill wording; how the overlay lines up with the drawing; brush engine (one pressure-sensitive pencil plus an eraser); randomisation ranges; file structure and framework. Open question: no backup or export in v1.

## Decisions added after the builder check (approved 2026-12-04)
- Progression: after Check, you self-check "Got it" or "Again". "Again" repeats the drill with a new angle and model. "Got it" moves you on, and earlier skills come back for short reviews. During any attempt, an attempts drawer (a small expandable tab, or a faint layer on the canvas) shows your previous tries at this drill.
- Characters: units 4–6 and payoffs use MakeHuman figures from RipplePose, with body, face, hair, pose, angle and light randomised and manga proportions set by sliders. Left and right limb proportions are always symmetrical.
- Viewer: the RipplePose viewer is Nathan's own code (React Three Fiber and three.js). MakeHuman supplies only the CC0 body asset; MPFB is used at build time and not shipped. The app's licence is undecided, so the viewer code stays in its own module.
- Units 7–8 add a tone brush, fill and a small palette. Check for those units shows a greyscale render or the palette side by side with the drawing.
- Lessons describe methods in their own words and link the sources. Nothing is copied.
- Build order: units 1–3 first, because units 4–6 need the RipplePose figures.
- Rapid iteration: prototype each drill as a Claude artifact (web-artifacts-builder) and try it on the iPad before porting it into the repo.
- Skills: frontend-design, web-artifacts-builder, impeccable, web-app-design, learning-design-pillars (run its review on each lesson flow), master-instructional-design (scaffolds that fade), school-skills rubric (2–3 item self-check), Three.js best practices, PWA, design-taste-frontend, claude-design. Custom skills to write: ipad-drawing-canvas, manga-fundamentals-curriculum.
