# Manga Studio design

Decided by Nathan on 2026-12-05 ("Quiet ink studio"). This file is the reason behind every visual choice; change the reason here before changing the look.

## Design read

A calm, iPad-first drawing practice app for beginner manga artists. A dark studio around one natural white page. The chrome stays out of the way; the page and the lesson figures are the loudest things on screen.

Dials: **ENERGY 1, RHYTHM 2, MOTION 1.** Quiet, steady, almost still.

## The page

- Paper is natural white `#F8F6F1` (`--color-page`, `PAPER` in `DrawingCanvas`, kept in step by hand) and ink is pure black, whatever the system appearance. Exports are flattened onto the paper.
- The page sits on a dark grey workspace (`--color-desk`) with a faint dot grid (`--color-dots`, `canvas/workspace.ts`). At rest the page is inset 12px so its edge shows; when you pan, twist or zoom, the page and the grid move together, so you can always see where the page ends. The grid is a background layer: it sits under the page and is never saved. A pen stroke has to start on the page.
- The page's edge is a 1.5px light ring and a soft dark glow, and its corners are `rounded-chip`. All three are divided by the zoom so they look the same on screen at any zoom and rotation.
- Exports and Library thumbnails come from the page canvas alone (flattened onto the paper), so the workspace is never in them.
- The chrome around it is dark (`--color-night` and friends) so the paper is the brightest, widest thing on screen. There is no light theme.

## Colour

| Token | Job |
| --- | --- |
| `night`, `card`, `raised`, `hair` | Surfaces, darkest to lightest. |
| `snow`, `mist` | Text, and the "selected" state (a snow fill with night text). |
| `azure` family | **The one main action on a screen** (`.pill-primary`) and the focus ring. Nothing else. |
| `mint` | Done and "Got it". |
| `coral` | Errors only. |

Rules:
- One primary button per screen. If a screen has a resume card and a next lesson, Resume is primary and Next lesson is soft.
- Selection (current tool, current step, chosen attempt) is snow, never azure.
- Text on azure uses `azure-deep` (white on it is 4.7:1); the lighter `azure` is only the focus ring.

## Shape

Three shapes, no others.

| Token | Value | For |
| --- | --- | --- |
| `rounded-full` | pill | Buttons, tabs, sliders: things a finger presses. Also progress dots and bars, which are geometry. |
| `rounded-surface` | 24px | Cards, dialogs, panels, the workspace that holds the page. |
| `rounded-chip` | 12px | Badges, notes, thumbnails, images inside a card, the page itself (inset 12px inside the 24px workspace). |

## Type

The system font (`-apple-system`, SF Pro). It is native on iPad, costs nothing to load, and works offline. Titles are bold and tight; secondary text is `mist`. Numbers in sliders and counts use tabular figures.

## Icons

A 2px round-stroke set (`ui/icons.tsx`), 22px. Each navigation icon says what the screen is: a sunrise for **Today** (the day's plan), a map for **Path**, stacked sheets for **Library** (your drawings).

## Motion

MOTION 1: opacity only, enter only, 150ms ease-out (`.fade-in`) on screen changes and dialogs. No slides, no scale, no exit animation, and nothing at all on the drawing session, because a stroke never waits for an animation. Buttons keep a 96% press. Everything is off under `prefers-reduced-motion`.

## Identity

One motif: a brush stroke that thins to a point (`.ink-rule`), like the last inch of a pen line. It sits under the Today and Path titles and marks the current tab in the landscape rail. It is the only decoration. Do not add a second one.

Glass: floating controls over the page are solid (`.glass`, 94% opaque, no blur). A blur over the live canvas redraws on every stroke.

## Not done yet

- `LibraryScreen` was left alone while it is being changed in another branch. It still has its mint "Got it" badge (correct) but no ink rule under its title; add `<span class="ink-rule mt-1 text-mist">` as on Today and Path.
