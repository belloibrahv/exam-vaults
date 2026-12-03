import Link from 'next/link';
import { ArrowRight, Info } from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { Tooltip } from '@/components/ui/tooltip';
import { bandTone } from '@/lib/readiness';
import type { Track } from '@/lib/learner';

export default function ReadinessCard({ focus }: { focus: Track | null }) {
  if (!focus) {
    return (
      <Card className="flex h-full flex-col justify-center p-8">
        <p className="t-overline">Exam readiness</p>
        <h2 className="mt-2 text-xl font-semibold">Choose your target certification</h2>
        <p className="mt-2 max-w-md text-sm text-ink-secondary">
          Readiness combines practice scores, syllabus coverage, consistency and accuracy into one honest number. Commit to a
          certification to start tracking it.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/dashboard/commitment">
              Make your commitment <ArrowRight />
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  const r = focus.readiness;
  const tone = bandTone[r.band];
  const cta = focus.locked
    ? { href: `/dashboard/learning/${focus.slug}`, label: 'Continue learning path' }
    : focus.questionCount > 0
      ? { href: `/exam/start?certificationId=${focus.id}`, label: focus.attempts ? 'Take another practice exam' : 'Take your first practice exam' }
      : { href: `/dashboard/learning/${focus.slug}`, label: 'Open learning path' };

  return (
    <Card className="h-full p-6 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <p className="t-overline">Exam readiness</p>
          <Tooltip content="Weighted from practice scores (45%), syllabus coverage (25%), 14-day consistency (15%) and knowledge-check accuracy (15%).">
            <button aria-label="How readiness is calculated" className="text-ink-muted hover:text-ink">
              <Info className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>
        <div className="flex min-w-0 items-center gap-2 text-xs text-ink-muted">
          <CloudProviderLogo provider={focus.provider.slug} size={16} />
          <span className="truncate">{focus.code}</span>
        </div>
      </div>

      <div className="mt-5 grid gap-7 sm:grid-cols-[auto,minmax(0,1fr)] sm:items-center">
        <ProgressRing value={r.score} size={148} stroke={12} tone={tone} label="Readiness score" className="mx-auto">
          <span className="text-4xl font-semibold tracking-tight tabular">{r.score}</span>
          <span className="mt-0.5 text-xs font-medium text-ink-muted">{r.label}</span>
        </ProgressRing>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug">{focus.name}</h2>
          <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{r.guidance}</p>
          <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3">
            {r.components.map((c) => (
              <div key={c.key}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="truncate text-ink-muted">{c.label}</span>
                  <span className="font-medium text-ink tabular">{c.value}</span>
                </div>
                <Progress value={c.value} size="sm" tone="ink" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button asChild>
          <Link href={cta.href}>
            {cta.label} <ArrowRight />
          </Link>
        </Button>
        {focus.bestScore !== null && (
          <span className="text-sm text-ink-muted">
            Best practice score <span className="font-semibold text-ink tabular">{focus.bestScore}%</span>
          </span>
        )}
      </div>
    </Card>
  );
}
