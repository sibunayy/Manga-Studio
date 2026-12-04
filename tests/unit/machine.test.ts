import { describe, it, expect } from 'vitest';
import { transition } from '../../src/session/machine';
import type { SessionStep } from '../../src/session/types';

describe('session machine', () => {
  it('warmup NEXT → drill', () => expect(transition('warmup', { type: 'NEXT' })).toBe('drill'));
  it('drill CHECK → check', () => expect(transition('drill', { type: 'CHECK' })).toBe('check'));
  it('check NEXT → selfcheck', () => expect(transition('check', { type: 'NEXT' })).toBe('selfcheck'));
  it('selfcheck got-it → payoff', () => expect(transition('selfcheck', { type: 'VERDICT', verdict: 'got-it' })).toBe('payoff'));
  it('again returns to drill', () => expect(transition('selfcheck', { type: 'VERDICT', verdict: 'again' })).toBe('drill'));
  it('payoff FINISH → done', () => expect(transition('payoff', { type: 'FINISH' })).toBe('done'));

  it('an invalid event is a no-op', () => {
    const cases: [SessionStep, Parameters<typeof transition>[1]][] = [
      ['warmup', { type: 'CHECK' }],
      ['drill', { type: 'NEXT' }],
      ['check', { type: 'FINISH' }],
      ['selfcheck', { type: 'NEXT' }],
      ['payoff', { type: 'VERDICT', verdict: 'got-it' }],
      ['done', { type: 'NEXT' }],
    ];
    for (const [s, e] of cases) expect(transition(s, e)).toBe(s);
  });
});
