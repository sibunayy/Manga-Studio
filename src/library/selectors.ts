import { allLessons } from '../curriculum/units';
import type { Attempt } from './db';

export interface SkillStat {
  skill: string;
  sessions: number;
  lastPractised: number | null;
  gotIt: boolean;
}

const drills = (attempts: Attempt[]) => attempts.filter((a) => a.kind === 'drill');

function skillOf(): Map<string, string> {
  return new Map(allLessons().map((l) => [l.id, l.skill]));
}

export function skillMap(attempts: Attempt[]): SkillStat[] {
  const skills = [...new Set(allLessons().map((l) => l.skill))];
  const of = skillOf();
  const stats = new Map<string, SkillStat>(skills.map((s) => [s, { skill: s, sessions: 0, lastPractised: null, gotIt: false }]));
  for (const a of drills(attempts)) {
    const st = stats.get(of.get(a.lessonId) ?? '');
    if (!st) continue;
    st.sessions++;
    st.lastPractised = Math.max(st.lastPractised ?? 0, a.finishedAt);
    if (a.verdict === 'got-it') st.gotIt = true;
  }
  return skills.map((s) => stats.get(s)!);
}

export function beforeAfter(attempts: Attempt[]): { skill: string; first: Attempt; latest: Attempt | null }[] {
  const of = skillOf();
  const bySkill = new Map<string, Attempt[]>();
  for (const a of drills(attempts)) {
    const s = of.get(a.lessonId);
    if (!s) continue;
    bySkill.set(s, [...(bySkill.get(s) ?? []), a]);
  }
  const order = [...new Set(allLessons().map((l) => l.skill))];
  return order
    .filter((s) => bySkill.has(s))
    .map((skill) => {
      const list = bySkill.get(skill)!.sort((x, y) => x.finishedAt - y.finishedAt);
      return { skill, first: list[0], latest: list.length > 1 ? list[list.length - 1] : null };
    });
}

function localDay(t: number): string {
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function historyByDay(attempts: Attempt[]): { day: string; attempts: Attempt[] }[] {
  const groups = new Map<string, Attempt[]>();
  for (const a of [...attempts].sort((x, y) => y.finishedAt - x.finishedAt)) {
    const k = localDay(a.finishedAt);
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  return [...groups.entries()].map(([day, list]) => ({ day, attempts: list }));
}
