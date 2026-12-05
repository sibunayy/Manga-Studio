import { useEffect, useState } from 'react';
import type { Attempt } from './db';
import { useAttempts } from './useAttempts';
import { LoadError, Skeleton } from '../ui/LoadStates';
import { beforeAfter, historyByDay, skillMap } from './selectors';
import { lessonById } from '../curriculum/units';
import { BackupPanel } from './BackupPanel';

function Picture({ a, label }: { a: Attempt; label: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(a.thumb);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [a.thumb]);
  return (
    <figure className="flex flex-col gap-2">
      {url && <img src={url} alt={`${label}, ${new Date(a.finishedAt).toLocaleDateString()}`} loading="lazy" className="h-44 w-44 rounded-[22px] bg-page object-contain ring-1 ring-white/10" />}
      <figcaption className="text-sm text-mist">{label}</figcaption>
    </figure>
  );
}

function ago(t: number): string {
  const days = Math.floor((Date.now() - t) / 86_400_000);
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

export function LibraryScreen({ onGoToday }: { onGoToday: () => void }) {
  const lib = useAttempts();

  const back = (
    <div className="mb-6 flex items-center gap-4">
      <h1 className="text-[34px] font-bold tracking-tight">Library</h1>
    </div>
  );
  if (lib.status === 'loading')
    return (
      <div className="px-6 pt-5" aria-busy="true">
        {back}
        <Skeleton className="flex flex-wrap gap-3" blocks={['h-44 w-44', 'h-44 w-44', 'h-44 w-44']} />
      </div>
    );
  if (lib.status === 'error')
    return (
      <div className="px-6 pt-5">
        {back}
        <LoadError what="your drawings" onRetry={lib.retry} />
      </div>
    );
  const { attempts } = lib;
  return (
    <div className="h-full overflow-y-auto px-6 pb-28 pt-5">
      {back}
      {!attempts.length && (
        <div className="flex max-w-md flex-col items-start gap-5 rounded-[24px] bg-card p-6">
          <p className="text-lg text-mist text-pretty">Your drawings will appear here after your first session.</p>
          <button className="pill pill-primary" onClick={onGoToday}>Start today&apos;s lesson</button>
        </div>
      )}
      {attempts.length > 0 && <>
      <section className="mb-10">
        <h2 className="mb-4 text-xl font-bold tracking-tight">Before and after</h2>
        <div className="flex flex-wrap gap-8">
          {beforeAfter(attempts).map((p) => (
            <div key={p.skill} data-testid="before-after">
              <p className="mb-3 text-lg font-semibold">{p.skill}</p>
              <div className="flex gap-3">
                <Picture a={p.first} label={p.latest ? 'First' : 'Only try so far'} />
                {p.latest && <Picture a={p.latest} label="Latest" />}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="mb-10">
        <h2 className="mb-4 text-xl font-bold tracking-tight">Skills</h2>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {skillMap(attempts).map((s) => (
            <li key={s.skill} className="rounded-[22px] bg-card p-5">
              <p className="text-lg font-semibold">{s.skill}{s.gotIt && <span className="ml-2 rounded-full bg-mint/20 px-2.5 py-0.5 text-sm text-mint">got it</span>}</p>
              <p className="mt-1 text-sm text-mist">
                <span>{s.sessions} {s.sessions === 1 ? 'session' : 'sessions'}</span>
                {s.lastPractised ? ` · last practised ${ago(s.lastPractised)}` : ''}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-bold tracking-tight">History</h2>
        {historyByDay(attempts).map((d) => (
          <div key={d.day} className="mb-6">
            <p className="mb-3 text-base font-semibold text-mist">{new Date(d.day + 'T00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <div className="flex flex-wrap gap-3">
              {d.attempts.map((a) => (
                <Picture key={a.id} a={a} label={`${lessonById(a.lessonId)?.title ?? ''} · ${a.kind}`} />
              ))}
            </div>
          </div>
        ))}
      </section>
      </>}
      <BackupPanel hasDrawings={attempts.length > 0} onChanged={lib.reload} />
    </div>
  );
}
