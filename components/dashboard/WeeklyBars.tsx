import { cn } from '@/lib/utils';

/** Compact 7-day activity bars. */
export default function WeeklyBars({ days }: { days: { date: string; actions: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.actions));
  const today = days[days.length - 1]?.date;
  return (
    <div className="flex h-16 items-end gap-1.5">
      {days.map((d) => (
        <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
          <div
            className={cn('w-full rounded-sm', d.actions ? 'bg-brand' : 'bg-surface-sunken', d.date === today && d.actions && 'bg-ink')}
            style={{ height: `${Math.max(8, (d.actions / max) * 48)}px` }}
            title={`${d.date}: ${d.actions}`}
          />
          <span className="text-2xs text-ink-muted">{new Date(d.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'narrow' })}</span>
        </div>
      ))}
    </div>
  );
}
