import type { Tool } from './types';

/**
 * Which tools and references have shipped. A unit that needs a tool stays off the Path and Today screens,
 * and out of the lesson order, until that tool is true here. Flip each flag in the PR that merges the tool.
 */
export const TOOLS_READY: Record<Tool, boolean> = {
  figure: false, // posable figure reference (unit 6)
  tone: false, // tone brush (unit 7)
  fill: false, // fill (unit 8)
  palette: false, // palette (unit 8)
};

export function unitReady(needs: Tool[] | undefined): boolean {
  return (needs ?? []).every((t) => TOOLS_READY[t]);
}
