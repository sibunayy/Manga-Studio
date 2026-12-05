/** Shown when saved drawings could not be read, so a storage failure never looks like an empty library. */
export function StorageError() {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-card p-4 ring-1 ring-coral/40">
      <p className="text-[15px] leading-snug">Your saved drawings could not be loaded. Reload to try again.</p>
      <button className="pill pill-soft" onClick={() => location.reload()}>Reload</button>
    </div>
  );
}
