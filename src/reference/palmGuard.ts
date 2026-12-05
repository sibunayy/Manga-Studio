/**
 * Decides which touches on the 3D reference may rotate it. A resting palm lands on
 * the reference while the Pencil draws, or just before / after, so touches are
 * refused while a pen is down and for a short grace period after it lifts, and a
 * touch that was already rotating freezes as soon as the pen goes down.
 */
export const PEN_GRACE_MS = 500;

export class PalmGuard {
  private penDown = false;
  private penUpAt = -Infinity;
  private blocked = new Set<number>();

  pen(type: string, now: number) {
    if (type === 'pointerdown') this.penDown = true;
    else if (type === 'pointerup' || type === 'pointercancel') {
      this.penDown = false;
      this.penUpAt = now;
    }
  }

  /** Whether a touch event on the reference should reach the orbit controls. */
  allowTouch(type: string, id: number, now: number): boolean {
    if (type === 'pointerdown') {
      const refuse = this.penDown || now - this.penUpAt < PEN_GRACE_MS;
      if (refuse) this.blocked.add(id);
      else this.blocked.delete(id);
      return !refuse;
    }
    const wasBlocked = this.blocked.has(id);
    if (type === 'pointerup' || type === 'pointercancel') {
      this.blocked.delete(id);
      return !wasBlocked;
    }
    return !wasBlocked && !this.penDown;
  }
}
