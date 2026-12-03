'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flag,
  Lightbulb,
  RotateCcw,
  Share2,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  XCircle,
  Zap,
} from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import ShareDialog from '@/components/share/ShareDialog';
import { refreshMe } from '@/components/shell/useMe';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/misc';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { cn, formatTime } from '@/lib/utils';

interface AnswerView {
  id: string;
  isCorrect: boolean;
  isFlagged: boolean;
  timeSpent: number | null;
  selected: string[];
  question: {
    text: string;
    options: { id: string; text: string }[];
    correct: string[];
    explanation: string;
    topic: string;
  };
}

interface Props {
  isOwner: boolean;
  initialFilter: 'all' | 'incorrect';
  attempt: {
    id: string;
    score: number;
    passed: boolean;
    passingScore: number;
    correct: number;
    total: number;
    timeSpent: number;
    completedAt: string;
    canRetakeAt: string | null;
    xpAwarded: number;
    previousScore: number | null;
  };
  certification: { id: string; name: string; code: string; slug: string; providerSlug: string; providerName: string };
  domains: { name: string; correct: number; total: number; percent: number }[];
  answers: AnswerView[];
}

type Filter = 'all' | 'incorrect' | 'flagged' | 'correct';
const LETTERS = 'ABCDEFGH';

export default function ResultsClient({ isOwner, initialFilter, attempt, certification, domains, answers }: Props) {
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    refreshMe(); // XP and streak just changed
  }, []);

  const incorrect = answers.filter((a) => !a.isCorrect);
  const flagged = answers.filter((a) => a.isFlagged);
  const visible = useMemo(
    () =>
      answers
        .map((a, i) => ({ a, n: i + 1 }))
        .filter(({ a }) =>
          filter === 'all' ? true : filter === 'incorrect' ? !a.isCorrect : filter === 'flagged' ? a.isFlagged : a.isCorrect
        ),
    [answers, filter]
  );

  const gap = attempt.score - attempt.passingScore;
  const delta = attempt.previousScore !== null ? attempt.score - attempt.previousScore : null;
  const weakest = domains.filter((d) => d.percent < attempt.passingScore).slice(0, 3);
  const avgPerQ = attempt.total ? Math.round(attempt.timeSpent / attempt.total) : 0;
  const retakeLocked = attempt.canRetakeAt ? new Date(attempt.canRetakeAt) > new Date() : false;

  const shareMessage = attempt.passed
    ? `I just passed the ${certification.name} (${certification.code}) practice exam with ${attempt.score}% on ExamVaults. Discipline pays off.`
    : `Scored ${attempt.score}% on my ${certification.name} (${certification.code}) practice exam. Reviewing every miss and going again.`;

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/dashboard/exams">
            <ArrowLeft /> Practice exams
          </Link>
        </Button>
        <span className="text-xs text-ink-muted">
          {new Date(attempt.completedAt).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}
        </span>
      </div>

      {/* Hero */}
      <Card className="overflow-hidden">
        <div className={cn('h-1', attempt.passed ? 'bg-success' : 'bg-brand')} />
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[auto,1fr,auto] lg:items-center">
          <ProgressRing value={attempt.score} size={176} stroke={13} tone={attempt.passed ? 'success' : 'brand'} label="Score" className="mx-auto">
            <span className="text-[44px] font-semibold leading-none tracking-tight tabular">{attempt.score}%</span>
            <span className="mt-1.5 text-xs text-ink-muted">Pass mark {attempt.passingScore}%</span>
          </ProgressRing>

          <div className="text-center lg:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <Badge tone={attempt.passed ? 'success' : 'danger'}>
                {attempt.passed ? <CheckCircle2 /> : <XCircle />}
                {attempt.passed ? 'Passed' : 'Not yet'}
              </Badge>
              {delta !== null && delta !== 0 && (
                <Badge tone={delta > 0 ? 'success' : 'warning'}>
                  {delta > 0 ? <TrendingUp /> : <TrendingDown />}
                  {delta > 0 ? '+' : ''}
                  {delta} pts vs last attempt
                </Badge>
              )}
              {attempt.xpAwarded > 0 && (
                <Badge tone="brand">
                  <Zap /> +{attempt.xpAwarded} XP
                </Badge>
              )}
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-sm text-ink-muted lg:justify-start">
              <CloudProviderLogo provider={certification.providerSlug} size={16} />
              {certification.providerName} · {certification.code}
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{certification.name}</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-secondary">
              {attempt.passed
                ? gap >= 10
                  ? 'Clean result with a comfortable margin. Lock it in with a light daily review, then book the real exam.'
                  : 'You passed, but the margin is thin. One more strong attempt will give you the buffer you need on exam day.'
                : `You were ${Math.abs(gap)} points short. That gap is specific and fixable. Follow the plan below.`}
            </p>
            <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-line pt-5 text-left">
              <Metric label="Correct" value={`${attempt.correct}/${attempt.total}`} />
              <Metric label="Time taken" value={formatTime(attempt.timeSpent)} />
              <Metric label="Avg / question" value={`${avgPerQ}s`} />
            </dl>
          </div>

          {isOwner && (
            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
              <ShareDialog
                type="EXAM_RESULT"
                examAttemptId={attempt.id}
                message={shareMessage}
                trigger={
                  <Button size="lg">
                    <Share2 /> Share result
                  </Button>
                }
              />
              {retakeLocked ? (
                <Button size="lg" variant="secondary" disabled>
                  <Clock /> Retake after cooldown
                </Button>
              ) : (
                <Button asChild size="lg" variant="secondary">
                  <Link href={`/exam/start?certificationId=${certification.id}`}>
                    <RotateCcw /> Retake exam
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5 [&>*]:min-w-0">
        {/* Plan */}
        <Card className="lg:col-span-2">
          <CardHeader
            icon={attempt.passed ? <Sparkles /> : <Target />}
            title={attempt.passed ? 'Lock it in' : 'Own it: your recovery plan'}
            description={attempt.passed ? 'Keep the standard until exam day.' : 'Three steps, in order. No shortcuts.'}
          />
          <CardBody>
            <ol className="space-y-4">
              {(attempt.passed
                ? [
                    { t: 'Review the misses anyway', d: `${incorrect.length} question${incorrect.length === 1 ? '' : 's'} still have something to teach you.` },
                    { t: 'Stay sharp daily', d: 'Keep your streak with short lessons and knowledge checks.' },
                    { t: 'Book the real exam', d: 'Schedule it while the material is fresh, ideally within 2 weeks.' },
                  ]
                : [
                    { t: `Review all ${incorrect.length} missed questions`, d: 'Read each explanation until you can say why the right answer is right.' },
                    {
                      t: weakest.length ? `Drill ${weakest[0].name}` : 'Revisit the learning path',
                      d: weakest.length ? `Your weakest area at ${weakest[0].percent}%. Re-read those lessons.` : 'Re-read the modules where you hesitated.',
                    },
                    { t: 'Retake after the cooldown', d: 'Come back rested and reviewed. Aim for pass mark + 10.' },
                  ]
              ).map((s, i) => (
                <li key={s.t} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-2xs font-semibold text-white">{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-ink">{s.t}</p>
                    <p className="mt-0.5 text-sm text-ink-muted">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-2">
              {incorrect.length > 0 && (
                <Button size="sm" variant="dark" onClick={() => setFilter('incorrect')}>
                  Review misses
                </Button>
              )}
              <Button asChild size="sm" variant="secondary">
                <Link href={`/dashboard/learning/${certification.slug}`}>
                  <BookOpen /> Study material
                </Link>
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Domains */}
        <Card className="lg:col-span-3">
          <CardHeader title="Performance by domain" description="Weakest first. Anything under the pass mark needs attention." />
          <CardBody className="space-y-4">
            {domains.map((d) => {
              const tone = d.percent >= attempt.passingScore + 10 ? 'success' : d.percent >= attempt.passingScore ? 'info' : d.percent >= attempt.passingScore - 15 ? 'warning' : 'danger';
              return (
                <div key={d.name}>
                  <div className="mb-1.5 flex items-center justify-between gap-4 text-sm">
                    <span className="truncate font-medium text-ink">{d.name}</span>
                    <span className="shrink-0 text-ink-muted tabular">
                      {d.correct}/{d.total} · <span className="font-semibold text-ink">{d.percent}%</span>
                    </span>
                  </div>
                  <div className="relative">
                    <Progress value={d.percent} tone={tone} />
                    <span className="absolute top-[-3px] h-[14px] w-px bg-ink/40" style={{ left: `${attempt.passingScore}%` }} aria-hidden />
                  </div>
                </div>
              );
            })}
            <p className="flex items-center gap-1.5 pt-1 text-xs text-ink-muted">
              <span className="inline-block h-3 w-px bg-ink/40" /> Pass mark ({attempt.passingScore}%)
            </p>
          </CardBody>
        </Card>
      </div>

      {/* Review */}
      <Card>
        <div className="flex flex-col gap-4 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="t-heading">Answer review</h2>
            <p className="text-sm text-ink-muted">Every miss is a lesson. Read the explanation, not just the answer.</p>
          </div>
          <div className="flex gap-1 rounded-lg bg-surface-muted p-1 text-xs">
            {(
              [
                ['all', `All ${answers.length}`],
                ['incorrect', `Incorrect ${incorrect.length}`],
                ['flagged', `Flagged ${flagged.length}`],
                ['correct', `Correct ${attempt.correct}`],
              ] as [Filter, string][]
            ).map(([f, label]) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn('rounded-md px-3 py-1.5 font-medium transition-colors', filter === f ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <ul className="divide-y divide-line">
          {visible.map(({ a, n }) => {
            const open = expanded.has(a.id) || filter === 'incorrect';
            return (
              <li key={a.id}>
                <button onClick={() => toggle(a.id)} className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-muted/50 sm:px-6" aria-expanded={open}>
                  <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full', a.isCorrect ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger')}>
                    {a.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span className="font-medium tabular">Q{n}</span>
                      <span>·</span>
                      <span>{a.question.topic}</span>
                      {a.isFlagged && (
                        <Badge tone="warning" size="sm">
                          <Flag /> Flagged
                        </Badge>
                      )}
                      {a.selected.length === 0 && (
                        <Badge tone="neutral" size="sm">
                          Unanswered
                        </Badge>
                      )}
                    </div>
                    <p className={cn('text-sm leading-6 text-ink', !open && 'line-clamp-2')}>{a.question.text}</p>
                  </div>
                  <ChevronDown className={cn('mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform', open && 'rotate-180')} />
                </button>
                {open && (
                  <div className="space-y-4 px-5 pb-5 sm:pl-16 sm:pr-6">
                    <div className="space-y-2">
                      {a.question.options.map((o, i) => {
                        const isCorrect = a.question.correct.includes(o.id);
                        const isChosen = a.selected.includes(o.id);
                        return (
                          <div
                            key={o.id}
                            className={cn(
                              'flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm',
                              isCorrect ? 'border-success/30 bg-success-soft' : isChosen ? 'border-danger/30 bg-danger-soft' : 'border-line'
                            )}
                          >
                            <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded text-2xs font-semibold', isCorrect ? 'bg-success text-white' : isChosen ? 'bg-danger text-white' : 'bg-surface-muted text-ink-muted')}>
                              {LETTERS[i]}
                            </span>
                            <span className="flex-1 text-ink">{o.text}</span>
                            {isCorrect && <span className="shrink-0 text-xs font-medium text-success">Correct answer</span>}
                            {isChosen && !isCorrect && <span className="shrink-0 text-xs font-medium text-danger">Your answer</span>}
                          </div>
                        );
                      })}
                    </div>
                    {a.question.explanation && (
                      <div className="flex gap-3 rounded-lg bg-info-soft p-4">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-info">Why</p>
                          <p className="mt-1 whitespace-pre-line text-sm leading-6 text-ink-secondary">{a.question.explanation}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {visible.length === 0 && <EmptyState icon={<CheckCircle2 />} title="Nothing to show" description="No questions match this filter." />}
      </Card>

      <div className="flex justify-center pb-4">
        <Button asChild variant="ghost">
          <Link href="/dashboard">
            Back to overview <ArrowUpRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold text-ink tabular">{value}</dd>
    </div>
  );
}
