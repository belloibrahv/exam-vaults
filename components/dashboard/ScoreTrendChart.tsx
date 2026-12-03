'use client';

import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function ScoreTrendChart({
  data,
  passingScore,
}: {
  data: { label: string; score: number; cert: string }[];
  passingScore: number;
}) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(188 0 4)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="rgb(188 0 4)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgb(230 230 234)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'rgb(120 120 132)' }} dy={6} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'rgb(120 120 132)' }} />
          <ReferenceLine
            y={passingScore}
            stroke="rgb(17 17 20)"
            strokeDasharray="4 4"
            strokeOpacity={0.5}
            label={{ value: `Pass ${passingScore}%`, position: 'insideTopRight', fontSize: 11, fill: 'rgb(72 72 82)' }}
          />
          <Tooltip
            cursor={{ stroke: 'rgb(212 212 218)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as { label: string; score: number; cert: string };
              return (
                <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-raised">
                  <p className="font-semibold text-ink">{p.score}%</p>
                  <p className="text-ink-muted">
                    {p.cert} · {p.label}
                  </p>
                </div>
              );
            }}
          />
          <Area type="monotone" dataKey="score" stroke="rgb(188 0 4)" strokeWidth={2} fill="url(#scoreFill)" dot={{ r: 3, fill: 'rgb(188 0 4)', strokeWidth: 0 }} activeDot={{ r: 5 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
