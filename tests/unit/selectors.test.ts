import { describe, it, expect } from 'vitest';
import { skillMap, beforeAfter, historyByDay } from '../../src/library/selectors';
import type { Attempt } from '../../src/library/db';

const DAY = 86_400_000;
const a = (id: string, lessonId: string, finishedAt: number, kind: Attempt['kind'] = 'drill', verdict: Attempt['verdict'] = 'again'): Attempt => ({
  id, lessonId, kind, verdict, startedAt: finishedAt - 1, finishedAt, thumb: new Blob(), strokesJson: '[]', reference: null,
});

describe('library selectors', () => {
  it('skillMap counts sessions per skill', () => {
    const m = skillMap([a('1', 'u1-l1', 1), a('2', 'u1-l1', 2, 'drill', 'got-it'), a('3', 'u2-l1', 3)]);
    const lines = m.find((s) => s.skill === 'Confident straight lines')!;
    expect(lines.sessions).toBe(2);
    expect(lines.lastPractised).toBe(2);
    expect(lines.gotIt).toBe(true);
    const curves = m.find((s) => s.skill === 'Confident curves')!;
    expect(curves.sessions).toBe(0);
    expect(curves.lastPractised).toBeNull();
  });

  it('skillMap is in curriculum order', () => {
    expect(skillMap([])[0].skill).toBe('Confident straight lines');
  });

  it('beforeAfter returns latest null with one attempt', () => {
    const r = beforeAfter([a('1', 'u1-l1', 1)]);
    expect(r.length).toBe(1);
    expect(r[0].first.id).toBe('1');
    expect(r[0].latest).toBeNull();
  });

  it('beforeAfter pairs first and latest per skill', () => {
    const r = beforeAfter([a('1', 'u1-l1', 1), a('2', 'u1-l1', 5), a('3', 'u1-l1', 3)]);
    expect(r[0].first.id).toBe('1');
    expect(r[0].latest!.id).toBe('2');
  });

  it('payoff attempts excluded from beforeAfter', () => {
    expect(beforeAfter([a('1', 'u1-l1', 1, 'payoff')])).toEqual([]);
  });

  it('historyByDay groups and sorts newest first', () => {
    const t0 = Date.UTC(2026, 11, 1, 12);
    const h = historyByDay([a('1', 'u1-l1', t0), a('2', 'u1-l1', t0 + DAY), a('3', 'u1-l2', t0 + DAY + 60_000)]);
    expect(h.map((d) => d.day)).toEqual(['2026-12-02', '2026-12-01']);
    expect(h[0].attempts.map((x) => x.id)).toEqual(['3', '2']);
  });
});
