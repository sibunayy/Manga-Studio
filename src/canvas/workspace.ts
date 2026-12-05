/** The dark workspace around the page: its dot grid and the page's edge. Look and reasons are in DESIGN.md. */

/** Gap in px between the workspace edge and the page when the view is at rest, so the page's edge is visible. */
export const PAGE_INSET = 12;

/** Dot spacing in page px, and the screen-px range it is kept in as the view zooms. */
const GRID = 28;
const MIN_STEP = 16;

/**
 * Dot spacing on screen. It follows the zoom so the grid reads as part of the workspace you are moving, and doubles
 * or halves (so dots line up with the ones before) to stay between MIN_STEP and 2 x MIN_STEP px apart.
 */
export function gridStep(zoom: number): number {
  let step = GRID * zoom;
  while (step < MIN_STEP) step *= 2;
  while (step >= MIN_STEP * 2) step /= 2;
  return step;
}

/**
 * Edge and glow of the page. Drawn in page units under the view's zoom, so each width is divided by the zoom to
 * stay the same on screen: 1.5px ring, 28px soft glow, 12px corners at any zoom. The glow is centred, so it reads
 * the same at any rotation.
 */
export function pageEdge(zoom: number): { boxShadow: string; borderRadius: string } {
  const z = Math.max(zoom, 0.01);
  return {
    boxShadow: `0 0 0 ${1.5 / z}px rgba(255, 255, 255, 0.22), 0 0 ${28 / z}px ${4 / z}px rgba(0, 0, 0, 0.55)`,
    borderRadius: `${12 / z}px`,
  };
}

/** Whether a page point (in canvas px, 0,0 top-left) is on the page. */
export function onPage(x: number, y: number, width: number, height: number): boolean {
  return x >= 0 && y >= 0 && x <= width && y <= height;
}
