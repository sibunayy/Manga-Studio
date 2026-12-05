export function shouldDraw(e: { pointerType: string }, devMouse: boolean): boolean {
  if (e.pointerType === 'pen') return true;
  if (e.pointerType === 'mouse') return devMouse;
  return false;
}
