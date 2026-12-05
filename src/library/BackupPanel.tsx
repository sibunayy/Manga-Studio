import { useRef, useState } from 'react';
import { backupFilename, BackupError, exportLibrary, importLibrary, lastBackupAt, markBackedUp } from './backup';
import { SaveError } from './db';

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Save a copy of every drawing to a file, or bring one back. Drawings live only on this device until this is used. */
export function BackupPanel({ hasDrawings, onChanged }: { hasDrawings: boolean; onChanged: () => void }) {
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const [last, setLast] = useState(lastBackupAt);
  const input = useRef<HTMLInputElement>(null);

  const doExport = async () => {
    setBusy('export');
    setMessage(null);
    try {
      const { blob, count } = await exportLibrary();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFilename();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      markBackedUp();
      setLast(lastBackupAt());
      setMessage({ text: `Saved ${plural(count, 'drawing', 'drawings')} to a backup file.` });
    } catch {
      setMessage({ text: "Couldn't make the backup. Your drawings are still here. Try again.", bad: true });
    } finally {
      setBusy(null);
    }
  };

  const doImport = async (file: File) => {
    setBusy('import');
    setMessage(null);
    try {
      const r = await importLibrary(file);
      const parts = [`Restored ${plural(r.added, 'drawing', 'drawings')}.`];
      if (r.existing) parts.push(`${r.existing} already here.`);
      if (r.unreadable) parts.push(`${plural(r.unreadable, 'entry', 'entries')} couldn't be read.`);
      setMessage({ text: parts.join(' '), bad: r.added === 0 && r.unreadable > 0 });
      if (r.added) onChanged();
    } catch (e) {
      const text =
        e instanceof BackupError ? e.message : e instanceof SaveError ? "Couldn't save the drawings to this device. Free up space and try again." : "Couldn't read that file.";
      setMessage({ text, bad: true });
      onChanged();
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="backup-title" data-testid="backup-panel" className="mt-10 max-w-xl rounded-surface bg-card p-6">
      <h2 id="backup-title" className="text-xl font-bold tracking-tight">Backup</h2>
      <p className="mt-2 text-[15px] text-mist text-pretty">
        Your drawings are stored only on this device. Save a copy to Files so you can restore them if the app&apos;s data is ever cleared or you move to a new iPad.
      </p>
      <p className="mt-2 text-sm text-mist">{last ? `Last backup: ${new Date(last).toLocaleDateString()}` : 'No backup yet.'}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="pill pill-primary" disabled={busy !== null || !hasDrawings} onClick={() => void doExport()}>
          {busy === 'export' ? 'Saving…' : 'Export backup'}
        </button>
        <button className="pill pill-soft" disabled={busy !== null} onClick={() => input.current?.click()}>
          {busy === 'import' ? 'Restoring…' : 'Import backup'}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Backup file"
          data-testid="backup-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void doImport(f);
          }}
        />
      </div>
      <p role="status" className={`mt-3 min-h-6 text-[15px] ${message?.bad ? 'text-coral' : 'text-mint'}`}>{message?.text}</p>
    </section>
  );
}
