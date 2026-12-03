'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Brain, CheckCircle2, Clock, Layers, Lock, Search, SearchX, Unlock } from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { EmptyState, StatTile } from '@/components/ui/misc';
import { cn } from '@/lib/utils';

interface CertSummary {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  code: string;
  description: string;
  provider: { slug: string; name: string; displayName: string };
  level: { slug: string; name: string; displayName: string; order: number };
  lessonsTotal: number;
  lessonsDone: number;
  minutesTotal: number;
  minutesLeft: number;
  progress: number;
  nextLessonSlug: string | null;
}

function summarize(cert: any): CertSummary {
  const lessons = cert.learningModules.flatMap((m: any) => m.lessons);
  const isDone = (l: any) => !!l.userProgress?.[0]?.completed;
  const lessonsDone = lessons.filter(isDone).length;
  const minutesTotal = lessons.reduce((s: number, l: any) => s + (l.estimatedTime || 0), 0);
  const minutesLeft = lessons.filter((l: any) => !isDone(l)).reduce((s: number, l: any) => s + (l.estimatedTime || 0), 0);
  return {
    id: cert.id,
    slug: cert.slug,
    name: cert.name,
    fullName: cert.fullName,
    code: cert.code,
    description: cert.description,
    provider: cert.provider,
    level: cert.level,
    lessonsTotal: lessons.length,
    lessonsDone,
    minutesTotal,
    minutesLeft,
    progress: lessons.length ? Math.round((lessonsDone / lessons.length) * 100) : 0,
    nextLessonSlug: (lessons.find((l: any) => !isDone(l)) ?? lessons[0])?.slug ?? null,
  };
}

function formatMinutes(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
}

export default function LearningCatalog({ certifications }: { certifications: any[] }) {
  const [q, setQ] = useState('');
  const [provider, setProvider] = useState('all');
  const [status, setStatus] = useState('all');

  const all = useMemo(() => certifications.map(summarize), [certifications]);
  const providers = useMemo(() => Array.from(new Map(all.map((c) => [c.provider.slug, c.provider])).values()), [all]);

  const filtered = all.filter((c) => {
    if (provider !== 'all' && c.provider.slug !== provider) return false;
    if (status === 'in-progress' && !(c.progress > 0 && c.progress < 100)) return false;
    if (status === 'completed' && c.progress !== 100) return false;
    if (status === 'not-started' && c.progress !== 0) return false;
    if (q) {
      const s = q.toLowerCase();
      return c.name.toLowerCase().includes(s) || c.fullName.toLowerCase().includes(s) || c.code.toLowerCase().includes(s);
    }
    return true;
  });
  // In-progress paths first: momentum matters more than catalogue order.
  const sorted = [...filtered].sort((a, b) => Number(b.progress > 0 && b.progress < 100) - Number(a.progress > 0 && a.progress < 100));

  const inProgress = all.filter((c) => c.progress > 0 && c.progress < 100);
  const completed = all.filter((c) => c.progress === 100 && c.lessonsTotal > 0);
  const lessonsDone = all.reduce((s, c) => s + c.lessonsDone, 0);
  const resume = [...inProgress].sort((a, b) => b.progress - a.progress)[0];

  return (
    <div className="mt-8 space-y-8">
      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Paths in progress" value={inProgress.length} icon={<BookOpen />} />
        <StatTile label="Paths completed" value={completed.length} icon={<CheckCircle2 />} hint="Each one unlocks its practice exam" />
        <StatTile label="Lessons completed" value={lessonsDone} icon={<Layers />} />
        {resume ? (
          <Link
            href={`/dashboard/learning/${resume.slug}/lessons/${resume.nextLessonSlug}`}
            className="group flex flex-col justify-between rounded-xl border border-ink bg-ink p-5 text-ink-inverse shadow-card transition-colors hover:bg-ink/90"
          >
            <span className="text-sm text-ink-inverse/70">Pick up where you left off</span>
            <span className="mt-2 flex items-center justify-between gap-2">
              <span className="truncate text-base font-semibold">{resume.name}</span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </span>
            <Progress value={resume.progress} size="sm" className="mt-3 bg-white/15" label="Progress" />
          </Link>
        ) : (
          <StatTile label="Next step" value="Pick a path" icon={<ArrowRight />} hint="Start with your committed certification" />
        )}
      </div>

      {/* Featured: provider-neutral foundations */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink text-ink-inverse">
            <Brain className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="t-heading">Cloud Foundations</h2>
              <Badge tone="brand" size="sm">
                Provider-neutral
              </Badge>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-ink-muted">
              The concepts every cloud exam assumes you know, with cited explanations and quizzes that get harder as your mastery grows.
            </p>
          </div>
          <Button asChild variant="secondary" className="shrink-0">
            <Link href="/dashboard/learning/cloud-foundations">
              Open track <ArrowRight />
            </Link>
          </Button>
        </div>
      </Card>

      {/* Filters */}
      <div>
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 shadow-card lg:flex-row lg:items-center">
          <div className="flex gap-1 overflow-x-auto rounded-lg bg-surface-muted p-1">
            <FilterTab active={provider === 'all'} onClick={() => setProvider('all')}>
              All
            </FilterTab>
            {providers.map((p) => (
              <FilterTab key={p.slug} active={provider === p.slug} onClick={() => setProvider(p.slug)}>
                <CloudProviderLogo provider={p.slug} size={16} />
                {p.name}
              </FilterTab>
            ))}
          </div>
          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:justify-end">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="lg:w-44" aria-label="Status">
              <option value="all">Any status</option>
              <option value="in-progress">In progress</option>
              <option value="not-started">Not started</option>
              <option value="completed">Completed</option>
            </Select>
            <div className="lg:w-72">
              <Input leadingIcon={<Search />} placeholder="Search by name or code" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search learning paths" />
            </div>
          </div>
        </div>

        <p className="mb-4 mt-6 text-sm text-ink-muted">
          {sorted.length} learning path{sorted.length === 1 ? '' : 's'}
        </p>

        {sorted.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sorted.map((c) => (
              <PathCard key={c.id} cert={c} />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState icon={<SearchX />} title="No learning paths match" description="Try a different provider, status or search term." />
          </Card>
        )}
      </div>
    </div>
  );
}

function PathCard({ cert: c }: { cert: CertSummary }) {
  const hasLessons = c.lessonsTotal > 0;
  const done = hasLessons && c.progress === 100;
  const href = hasLessons && c.nextLessonSlug ? `/dashboard/learning/${c.slug}/lessons/${c.nextLessonSlug}` : `/dashboard/learning/${c.slug}`;

  return (
    <Card interactive className="flex flex-col">
      <Link href={`/dashboard/learning/${c.slug}`} className="flex-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line">
              <CloudProviderLogo provider={c.provider.slug} size={24} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold text-ink">{c.name}</h3>
              <p className="text-xs text-ink-muted">
                {c.code} · {c.level.displayName ?? c.level.name}
              </p>
            </div>
          </div>
          {done ? (
            <Badge tone="success" size="sm">
              <CheckCircle2 /> Done
            </Badge>
          ) : c.progress > 0 ? (
            <Badge tone="brand" size="sm">
              In progress
            </Badge>
          ) : null}
        </div>
        <p className="mt-3 line-clamp-2 text-sm text-ink-muted">{c.description}</p>

        {hasLessons ? (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted tabular">
                {c.lessonsDone}/{c.lessonsTotal} lessons
              </span>
              <span className="font-semibold text-ink tabular">{c.progress}%</span>
            </div>
            <Progress value={c.progress} size="sm" tone={done ? 'success' : 'brand'} className="mt-1.5" label={`${c.name} progress`} />
          </div>
        ) : (
          <p className="mt-4 text-xs text-ink-muted">Lessons for this path are on the way.</p>
        )}
      </Link>

      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
        <span className="flex items-center gap-3 text-xs text-ink-muted">
          {hasLessons && (
            <span className="flex items-center gap-1 tabular">
              <Clock className="h-3 w-3" /> {done ? formatMinutes(c.minutesTotal) : `${formatMinutes(c.minutesLeft)} left`}
            </span>
          )}
          <span className={cn('flex items-center gap-1', done || !hasLessons ? 'text-success' : '')}>
            {done || !hasLessons ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
            Exam {done || !hasLessons ? 'unlocked' : 'locked'}
          </span>
        </span>
        <Button asChild size="sm" variant={c.progress > 0 && !done ? 'primary' : 'secondary'}>
          <Link href={href}>{!hasLessons ? 'View' : done ? 'Review' : c.progress > 0 ? 'Continue' : 'Start'}</Link>
        </Button>
      </div>
    </Card>
  );
}

function FilterTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors',
        active ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
      )}
    >
      {children}
    </button>
  );
}
