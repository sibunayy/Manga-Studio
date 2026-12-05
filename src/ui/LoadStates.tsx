/** Grey blocks shaped like the content that is loading. Hidden from screen readers; the region says it is busy. */
export function Skeleton({ blocks, className = '' }: { blocks: string[]; className?: string }) {
  return (
    <div aria-hidden="true" data-testid="loading" className={`skeleton-wait ${className}`}>
      {blocks.map((b, i) => (
        <div key={i} className={`animate-pulse rounded-surface bg-card motion-reduce:animate-none ${b}`} />
      ))}
    </div>
  );
}

/** A read from storage failed. Says so plainly, and does not pretend there is nothing saved. */
export function LoadError({ what, onRetry, children }: { what: string; onRetry: () => void; children?: React.ReactNode }) {
  return (
    <div role="alert" className="flex max-w-md flex-col items-start gap-4 rounded-surface bg-card p-6 ring-1 ring-coral/40">
      <div>
        <p className="text-lg font-semibold">Couldn&apos;t load {what}</p>
        <p className="mt-1 text-[15px] text-mist text-pretty">Storage on this device didn&apos;t answer. Try again, or close and reopen the app.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button className="pill pill-primary" onClick={onRetry}>Try again</button>
        {children}
      </div>
    </div>
  );
}
