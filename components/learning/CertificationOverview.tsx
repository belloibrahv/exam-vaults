'use client';

import Link from 'next/link';
import { format } from 'date-fns';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Clock,
  Lock,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { EmptyState, StatTile } from '@/components/ui/misc';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const TABS = ['overview', 'curriculum', 'progress'] as const;
type Tab = (typeof TABS)[number];

const isDone = (lesson: any) => !!lesson.userProgress?.[0]?.completed;

function formatMinutes(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
}

export default function CertificationOverview({
  certification,
  initialTab,
}: {
  certification: any;
  userId?: string;
  initialTab?: string;
}) {
  const tab: Tab = TABS.includes(initialTab as Tab) ? (initialTab as Tab) : 'overview';
  const base = `/dashboard/learning/${certification.slug}`;
  const examHref = `/exam/start?certificationId=${certification.id}`;

  const modules: any[] = certification.learningModules;
  const lessons = modules.flatMap((m) => m.lessons);
  const totalLessons = lessons.length;
  const completedLessons = lessons.filter(isDone).length;
  const progress = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const totalTime = lessons.reduce((s: number, l: any) => s + (l.estimatedTime || 0), 0);
  const remainingTime = lessons.filter((l: any) => !isDone(l)).reduce((s: number, l: any) => s + (l.estimatedTime || 0), 0);
  const nextLesson = lessons.find((l: any) => !isDone(l)) ?? lessons[0];
  const examUnlocked = totalLessons === 0 || completedLessons === totalLessons;

  const attempts: any[] = certification.examAttempts.filter((a: any) => a.completedAt);
  const bestScore = attempts.length ? Math.round(Math.max(...attempts.map((a) => a.score ?? 0))) : null;
  const passed = attempts.some((a) => a.passed);
  const prerequisites: string[] = Array.isArray(certification.prerequisites) ? certification.prerequisites : [];

  const primaryCta = !totalLessons ? null : progress === 100 ? 'Review lessons' : progress === 0 ? 'Start learning' : 'Continue learning';

  return (
    <div>
      <Link href="/dashboard/learning" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Learning center
      </Link>

      {/* Hero */}
      <Card className="mt-4 p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-line bg-surface">
              <CloudProviderLogo provider={certification.provider.slug} size={34} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="outline" size="sm">
                  {certification.code}
                </Badge>
                <Badge size="sm">{certification.level.displayName ?? certification.level.name}</Badge>
                {passed && (
                  <Badge tone="success" size="sm">
                    <Trophy /> Passed
                  </Badge>
                )}
              </div>
              <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{certification.fullName}</h1>
              <p className="mt-1 text-sm text-ink-muted">{certification.provider.displayName}</p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <ProgressRing value={progress} size={84} stroke={8} tone={progress === 100 ? 'success' : 'brand'} label="Learning path progress">
              <span className="text-lg font-semibold tabular text-ink">{progress}%</span>
            </ProgressRing>
            <div className="flex flex-col gap-2">
              {primaryCta && nextLesson && (
                <Button asChild>
                  <Link href={`${base}/lessons/${nextLesson.slug}`}>
                    {primaryCta} <ArrowRight />
                  </Link>
                </Button>
              )}
              <Button asChild variant="secondary">
                <Link href={examHref}>
                  {examUnlocked ? <ClipboardCheck /> : <Lock />}
                  Practice exam
                </Link>
              </Button>
            </div>
          </div>
        </div>
        {!examUnlocked && (
          <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm text-ink-muted">
            <Lock className="h-3.5 w-3.5" />
            Finish {totalLessons - completedLessons} more lesson{totalLessons - completedLessons === 1 ? '' : 's'} (about{' '}
            {formatMinutes(remainingTime)}) to unlock the practice exam.
          </p>
        )}
      </Card>

      <Tabs defaultValue={tab} className="mt-6">
        <TabsList>
          <TabsTrigger value="overview">
            <Target /> Overview
          </TabsTrigger>
          <TabsTrigger value="curriculum">
            <BookOpen /> Learning path
          </TabsTrigger>
          <TabsTrigger value="progress">
            <TrendingUp /> Progress
          </TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader title="About this certification" />
                <CardBody>
                  <p className="t-body">{certification.description}</p>
                  {prerequisites.length > 0 && (
                    <>
                      <p className="t-overline mt-6">Recommended background</p>
                      <ul className="mt-3 space-y-2">
                        {prerequisites.map((p, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-ink-secondary">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> {p}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </CardBody>
              </Card>

              {certification.domains.length > 0 && (
                <Card>
                  <CardHeader title="Exam domains" description="How the real exam is weighted." />
                  <CardBody className="space-y-4">
                    {certification.domains.map((d: any) => (
                      <div key={d.id}>
                        <div className="flex items-baseline justify-between gap-4">
                          <p className="text-sm font-medium text-ink">{d.name}</p>
                          <span className="text-sm font-semibold tabular text-ink">{d.weight}%</span>
                        </div>
                        {d.description && <p className="mt-0.5 text-xs text-ink-muted">{d.description}</p>}
                        <Progress value={d.weight} size="sm" tone="ink" className="mt-2" label={`${d.name} weight`} />
                      </div>
                    ))}
                  </CardBody>
                </Card>
              )}
            </div>

            <Card className="h-fit">
              <CardHeader title="Exam facts" />
              <CardBody>
                <dl className="divide-y divide-line text-sm">
                  {[
                    ['Duration', `${certification.examDuration} min`],
                    ['Questions', certification.questionCount],
                    ['Passing score', `${certification.passingScore}%`],
                    ['Difficulty', `${certification.difficulty} / 5`],
                    ...(certification.examCost ? [['Exam fee', `$${certification.examCost}`]] : []),
                    ['Course length', formatMinutes(totalTime)],
                  ].map(([k, v]) => (
                    <div key={k as string} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                      <dt className="text-ink-muted">{k}</dt>
                      <dd className="font-medium tabular text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
              </CardBody>
            </Card>
          </div>
        </TabsContent>

        {/* Curriculum */}
        <TabsContent value="curriculum" className="mt-6 space-y-4">
          {modules.length === 0 && (
            <Card>
              <EmptyState icon={<BookOpen />} title="Lessons are on the way" description="This learning path has no lessons yet." />
            </Card>
          )}
          {modules.map((m, mi) => {
            const finished = m.lessons.filter(isDone).length;
            const pct = m.lessons.length ? Math.round((finished / m.lessons.length) * 100) : 0;
            return (
              <Card key={m.id}>
                <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0">
                    <p className="t-overline">Module {mi + 1}</p>
                    <h3 className="t-heading mt-1">{m.title}</h3>
                    {m.description && <p className="mt-0.5 text-sm text-ink-muted">{m.description}</p>}
                  </div>
                  <div className="flex w-full shrink-0 items-center gap-3 sm:w-44">
                    <Progress value={pct} size="sm" tone={pct === 100 ? 'success' : 'brand'} label={`${m.title} progress`} />
                    <span className="text-xs tabular text-ink-muted">
                      {finished}/{m.lessons.length}
                    </span>
                  </div>
                </div>
                <ul className="divide-y divide-line">
                  {m.lessons.map((l: any) => {
                    const complete = isDone(l);
                    const up = l.id === nextLesson?.id && !complete;
                    return (
                      <li key={l.id}>
                        <Link
                          href={`${base}/lessons/${l.slug}`}
                          className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-muted/60 sm:px-6"
                        >
                          {complete ? (
                            <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-success" />
                          ) : (
                            <Circle className={cn('h-[18px] w-[18px] shrink-0', up ? 'text-brand' : 'text-line-strong')} />
                          )}
                          <span className={cn('flex-1 text-sm', complete ? 'text-ink-secondary' : 'font-medium text-ink')}>{l.title}</span>
                          {up && (
                            <Badge tone="brand" size="sm">
                              Up next
                            </Badge>
                          )}
                          <span className="flex items-center gap-1 text-xs tabular text-ink-muted">
                            <Clock className="h-3 w-3" /> {l.estimatedTime}m
                          </span>
                          <ChevronRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </TabsContent>

        {/* Progress */}
        <TabsContent value="progress" className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Lessons completed" value={`${completedLessons}/${totalLessons}`} icon={<BookOpen />} />
            <StatTile label="Time remaining" value={formatMinutes(remainingTime)} icon={<Clock />} hint={`of ${formatMinutes(totalTime)} total`} />
            <StatTile label="Exam attempts" value={attempts.length} icon={<ClipboardCheck />} />
            <StatTile
              label="Best score"
              value={bestScore !== null ? `${bestScore}%` : '—'}
              icon={<Trophy />}
              hint={`Pass mark ${certification.passingScore}%`}
            />
          </div>

          <Card>
            <CardHeader title="Recent exam attempts" />
            {attempts.length ? (
              <ul className="mt-4 divide-y divide-line border-t border-line">
                {attempts.map((a) => (
                  <li key={a.id}>
                    <Link href={`/exam/results/${a.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-surface-muted/60 sm:px-6">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-ink">{format(new Date(a.completedAt), 'MMM d, yyyy · HH:mm')}</p>
                        <p className="text-xs text-ink-muted tabular">
                          {a.correctAnswers}/{a.totalQuestions} correct
                        </p>
                      </div>
                      <Badge tone={a.passed ? 'success' : 'neutral'} size="sm">
                        {a.passed ? 'Passed' : 'Not passed'}
                      </Badge>
                      <span className={cn('w-12 text-right text-sm font-semibold tabular', a.passed ? 'text-success' : 'text-ink')}>
                        {Math.round(a.score ?? 0)}%
                      </span>
                      <ChevronRight className="h-4 w-4 text-ink-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<ClipboardCheck />}
                title="No attempts yet"
                description={examUnlocked ? 'You are ready. Sit a timed practice exam.' : 'Complete the learning path to unlock the practice exam.'}
                action={
                  examUnlocked ? (
                    <Button asChild size="sm">
                      <Link href={examHref}>Start practice exam</Link>
                    </Button>
                  ) : undefined
                }
              />
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
