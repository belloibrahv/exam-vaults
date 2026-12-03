import { cn } from '@/lib/utils';

/** GitHub-style consistency grid. Columns are weeks, rows are weekdays. */
export default function ActivityHeatmap({
  days,
  className,
  showLegend = true,
}: {
  days: { date: string; actions: number }[];
  className?: string;
  showLegend?: boolean;
}) {
  if (!days.length) return null;
  const first = new Date(days[0].date + 'T00:00:00');
  const pad = first.getDay(); // align first column to Sunday
  const cells: ({ date: string; actions: number } | null)[] = [...Array(pad).fill(null), ...days];
  const weeks: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);
  const shades = ['bg-surface-sunken', 'bg-brand/25', 'bg-brand/45', 'bg-brand/70', 'bg-brand'];
  const months: { label: string; col: number }[] = [];
  weeks.forEach((w, i) => {
    const d = w.find(Boolean);
    if (!d) return;
    const dt = new Date(d.date + 'T00:00:00');
    const label = dt.toLocaleString('en', { month: 'short' });
    if (!months.length || months[months.length - 1].label !== label) months.push({ label, col: i });
  });

  return (
    <div className={cn('w-full overflow-x-auto scrollbar-thin', className)}>
      <div className="inline-flex flex-col gap-1.5">
        <div className="relative h-4 text-2xs text-ink-muted" style={{ width: weeks.length * 16 }}>
          {months.map((m) => (
            <span key={m.label + m.col} className="absolute" style={{ left: m.col * 16 }}>
              {m.label}
            </span>
          ))}
        </div>
        <div className="flex gap-1" role="img" aria-label={`Activity over the last ${days.length} days`}>
          {weeks.map((w, i) => (
            <div key={i} className="flex flex-col gap-1">
              {Array.from({ length: 7 }).map((_, j) => {
                const d = w[j];
                return (
                  <div
                    key={j}
                    title={d ? `${new Date(d.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}: ${d.actions} activit${d.actions === 1 ? 'y' : 'ies'}` : undefined}
                    className={cn('h-3 w-3 rounded-[3px]', d ? shades[level(d.actions)] : 'bg-transparent')}
                  />
                );
              })}
            </div>
          ))}
        </div>
        {showLegend && (
          <div className="mt-1 flex items-center justify-end gap-1 text-2xs text-ink-muted">
            Less
            {shades.map((s) => (
              <span key={s} className={cn('h-2.5 w-2.5 rounded-[3px]', s)} />
            ))}
            More
          </div>
        )}
      </div>
    </div>
  );
}
