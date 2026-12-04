import type { Verdict } from '../curriculum/progression';
import type { SessionStep } from './types';

export type { SessionStep };

export type SessionEvent =
  | { type: 'NEXT' }
  | { type: 'CHECK' }
  | { type: 'VERDICT'; verdict: Verdict }
  | { type: 'FINISH' };

export function transition(step: SessionStep, ev: SessionEvent): SessionStep {
  switch (step) {
    case 'warmup':
      return ev.type === 'NEXT' ? 'drill' : step;
    case 'drill':
      return ev.type === 'CHECK' ? 'check' : step;
    case 'check':
      return ev.type === 'NEXT' ? 'selfcheck' : step;
    case 'selfcheck':
      if (ev.type !== 'VERDICT') return step;
      return ev.verdict === 'got-it' ? 'payoff' : 'drill';
    case 'payoff':
      return ev.type === 'FINISH' ? 'done' : step;
    default:
      return step;
  }
}
