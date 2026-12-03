'use client';

import { useMemo, useState } from 'react';
import { Search, SearchX } from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import TrackCard from '@/components/dashboard/TrackCard';
import { Input, Select } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/misc';
import type { Track } from '@/lib/learner';
import { cn } from '@/lib/utils';

export default function ExamsCatalog({ tracks, committedId }: { tracks: Track[]; committedId: string | null }) {
  const [q, setQ] = useState('');
  const [provider, setProvider] = useState('all');
  const [level, setLevel] = useState('all');
  const [status, setStatus] = useState('all');

  const providers = useMemo(() => Array.from(new Map(tracks.map((t) => [t.provider.slug, t.provider])).values()), [tracks]);
  const levels = useMemo(
    () => Array.from(new Map(tracks.map((t) => [t.level.name, t.level])).values()).sort((a, b) => a.order - b.order),
    [tracks]
  );

  const filtered = tracks.filter((t) => {
    if (provider !== 'all' && t.provider.slug !== provider) return false;
    if (level !== 'all' && t.level.name !== level) return false;
    if (status === 'in-progress' && !(t.engaged && !t.passed)) return false;
    if (status === 'passed' && !t.passed) return false;
    if (status === 'available' && (t.locked || !t.questionCount)) return false;
    if (q) {
      const s = q.toLowerCase();
      return t.name.toLowerCase().includes(s) || t.code.toLowerCase().includes(s) || t.fullName.toLowerCase().includes(s);
    }
    return true;
  });

  // Committed first, then engaged, then catalogue order.
  const sorted = [...filtered].sort(
    (a, b) => Number(b.id === committedId) - Number(a.id === committedId) || Number(b.engaged) - Number(a.engaged)
  );

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 shadow-card lg:flex-row lg:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-surface-muted p-1">
          <ProviderTab active={provider === 'all'} onClick={() => setProvider('all')}>
            All
          </ProviderTab>
          {providers.map((p) => (
            <ProviderTab key={p.slug} active={provider === p.slug} onClick={() => setProvider(p.slug)}>
              <CloudProviderLogo provider={p.slug} size={16} />
              {p.name}
            </ProviderTab>
          ))}
        </div>
        <div className="grid flex-1 grid-cols-2 gap-2 lg:flex lg:justify-end">
          <Select value={level} onChange={(e) => setLevel(e.target.value)} className="lg:w-44" aria-label="Level">
            <option value="all">All levels</option>
            {levels.map((l) => (
              <option key={l.name} value={l.name}>
                {l.name}
              </option>
            ))}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="lg:w-44" aria-label="Status">
            <option value="all">Any status</option>
            <option value="in-progress">In progress</option>
            <option value="available">Unlocked</option>
            <option value="passed">Passed</option>
          </Select>
          <div className="col-span-2 lg:w-72">
            <Input leadingIcon={<Search />} placeholder="Search by name or code" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search certifications" />
          </div>
        </div>
      </div>

      <p className="mb-4 mt-6 text-sm text-ink-muted">
        {sorted.length} certification{sorted.length === 1 ? '' : 's'}
      </p>
      {sorted.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((t) => (
            <TrackCard key={t.id} track={t} committed={t.id === committedId} />
          ))}
        </div>
      ) : (
        <EmptyState icon={<SearchX />} title="No certifications match" description="Try a different provider, level or search term." />
      )}
    </div>
  );
}

function ProviderTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors',
        active ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
      )}
    >
      {children}
    </button>
  );
}
