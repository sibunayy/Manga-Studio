import { useEffect, useState } from 'react';
import { listAttempts, type Attempt } from './db';
import { beforeAfter, historyByDay, skillMap } from './selectors';
import { lessonById } from '../curriculum/units';

function Picture({ a, label }: { a: Attempt; label: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(a.thumb);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [a.thumb]);
  return (
    <figure className="flex flex-col gap-1">
      {url && <img src={url} alt={`${label}, ${new Date(a.finishedAt).toLocaleDateString()}`} loading="lazy" className="h-40 w-40 rounded-lg border border-chrome-1 bg-white object-contain" />}
      <figcaption className="text-sm text-chrome-2">{label}</figcaption>
    </figure>
  );
}

function ago(t: number): string {
  const days = Math.floor((Date.now() - t) / 86_400_000);
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

export function LibraryScreen({ onBack }: { onBack: () => void }) {
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  useEffect(() => {
    listAttempts().then(setAttempts, () => setAttempts([]));
  }, []);

  const back = <button className="mb-6 h-12 rounded-xl border border-chrome-1 bg-white px-5 text-base" onClick={onBack}>Back</button>;
  if (!attempts) return <div className="p-6">{back}</div>;
  if (!attempts.length)
    return (
      <div className="p-6">
        {back}
        <p className="text-lg">Your drawings will appear here after your first session.</p>
      </div>
    );

  return (
    <div className="h-full overflow-y-auto p-6">
      {back}
      <section className="mb-10">
        <h2 className="mb-4 text-lg font-medium">Before and after</h2>
        <div className="flex flex-wrap gap-8">
          {beforeAfter(attempts).map((p) => (
            <div key={p.skill} data-testid="before-after">
              <p className="mb-2 text-base">{p.skill}</p>
              <div className="flex gap-3">
                <Picture a={p.first} label={p.latest ? 'First' : 'Only try so far'} />
                {p.latest && <Picture a={p.latest} label="Latest" />}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="mb-10">
        <h2 className="mb-4 text-lg font-medium">Skills</h2>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {skillMap(attempts).map((s) => (
            <li key={s.skill} className="rounded-xl border border-chrome-1 bg-white p-4">
              <p className="text-base">{s.skill}{s.gotIt ? ' · got it' : ''}</p>
              <p className="text-sm text-chrome-2">
                {s.sessions} {s.sessions === 1 ? 'session' : 'sessions'}
                {s.lastPractised ? ` · last practised ${ago(s.lastPractised)}` : ''}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-4 text-lg font-medium">History</h2>
        {historyByDay(attempts).map((d) => (
          <div key={d.day} className="mb-6">
            <p className="mb-2 text-base text-chrome-3">{new Date(d.day + 'T00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <div className="flex flex-wrap gap-3">
              {d.attempts.map((a) => (
                <Picture key={a.id} a={a} label={`${lessonById(a.lessonId)?.title ?? ''} · ${a.kind}`} />
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
