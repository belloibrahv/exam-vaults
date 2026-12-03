import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Award, BookOpen, CalendarCheck, CheckCircle2, ClipboardCheck, Flame, Timer } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { loadSharePayload, shareHeadline, shareMessage, shareUrl } from '@/lib/share';
import ExamVaultsLogo from '@/components/ExamVaultsLogo';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import ActivityHeatmap from '@/components/dashboard/ActivityHeatmap';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProgressRing } from '@/components/ui/progress';
import { formatTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { token: string } }): Promise<Metadata> {
  const payload = await loadSharePayload(params.token);
  if (!payload) return { title: 'Link unavailable', robots: { index: false } };
  const title = shareHeadline(payload);
  const description = shareMessage(payload);
  const image = `/api/share/${params.token}/image`;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, url: shareUrl(params.token), images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function SharePage({ params }: { params: { token: string } }) {
  const payload = await loadSharePayload(params.token);
  if (!payload) notFound();

  // Count human views (social crawlers fetch the image route, not this page body, in most cases).
  prisma.shareLink.update({ where: { token: params.token }, data: { views: { increment: 1 } } }).catch(() => {});

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="ExamVaults">
            <ExamVaultsLogo size={30} variant="full" />
          </Link>
          <Button asChild size="sm" variant="secondary">
            <Link href="/auth/signup">Start preparing</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        {payload.type === 'EXAM_RESULT' ? (
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="h-1.5 bg-brand" />
            <div className="grid gap-10 p-8 sm:p-12 md:grid-cols-[auto,1fr] md:items-center">
              <ProgressRing value={payload.result.score} size={200} stroke={14} tone={payload.result.passed ? 'success' : 'brand'} label="Score">
                <span className="text-5xl font-semibold tracking-tight tabular">{payload.result.score}%</span>
                <span className="mt-1 text-xs text-ink-muted">Pass mark {payload.result.passingScore}%</span>
              </ProgressRing>
              <div>
                <Badge tone={payload.result.passed ? 'success' : 'brand'}>
                  {payload.result.passed ? <><CheckCircle2 /> Passed</> : 'In training'}
                </Badge>
                <div className="mt-4 flex items-center gap-2 text-sm text-ink-muted">
                  <CloudProviderLogo provider={payload.result.providerSlug} size={18} />
                  {payload.result.provider} · {payload.result.code}
                </div>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{payload.result.certification}</h1>
                <p className="mt-2 text-ink-secondary">Practice exam result</p>
                <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-6">
                  <Stat icon={<ClipboardCheck />} label="Correct" value={`${payload.result.correct}/${payload.result.total}`} />
                  <Stat icon={<Timer />} label="Time" value={formatTime(payload.result.timeSpent)} />
                  <Stat icon={<CalendarCheck />} label="Date" value={new Date(payload.result.completedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })} />
                </dl>
              </div>
            </div>
            <Learner name={payload.learner.name} rank={payload.learner.rank} level={payload.learner.level} streak={payload.learner.streak} />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="h-1.5 bg-brand" />
            <div className="p-8 sm:p-12">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <Avatar name={payload.learner.name} size="xl" />
                  <div>
                    <p className="t-overline">Certification progress</p>
                    <h1 className="mt-1 text-3xl font-semibold tracking-tight">{payload.learner.name}</h1>
                    <p className="mt-1 text-ink-secondary">
                      {payload.learner.rank} · Level {payload.learner.level} · {payload.learner.totalXP.toLocaleString()} XP
                    </p>
                  </div>
                </div>
                {payload.progress.focus && (
                  <ProgressRing value={payload.progress.focus.readiness} size={128} stroke={11} label="Readiness">
                    <span className="text-3xl font-semibold tabular">{payload.progress.focus.readiness}%</span>
                    <span className="text-2xs text-ink-muted">ready</span>
                  </ProgressRing>
                )}
              </div>
              {payload.progress.focus && (
                <div className="mt-8 flex items-center gap-3 rounded-xl border border-line bg-surface-muted/50 p-4">
                  <CloudProviderLogo provider={payload.progress.focus.providerSlug} size={24} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">Preparing for {payload.progress.focus.name}</p>
                    <p className="text-xs text-ink-muted">
                      {payload.progress.focus.code} · {payload.progress.focus.readinessLabel}
                      {payload.progress.focus.bestScore !== null && ` · Best practice score ${payload.progress.focus.bestScore}%`}
                    </p>
                  </div>
                </div>
              )}
              <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <BigStat icon={<Flame />} label="Day streak" value={payload.learner.streak} />
                <BigStat icon={<BookOpen />} label="Lessons" value={payload.progress.lessonsCompleted} />
                <BigStat icon={<ClipboardCheck />} label="Practice exams" value={payload.progress.examsCompleted} />
                <BigStat icon={<Award />} label="Achievements" value={payload.progress.achievements} />
              </dl>
              <div className="mt-8">
                <p className="mb-3 text-sm font-medium text-ink">Consistency, last 12 weeks</p>
                <ActivityHeatmap days={payload.progress.calendar} />
              </div>
            </div>
          </div>
        )}

        <section className="mt-10 rounded-2xl bg-ink px-8 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-semibold tracking-tight text-white">Discipline is a skill. Train it.</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-white/70">
            ExamVaults turns certification prep into a daily practice with measurable readiness for AWS, Azure and Google Cloud.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/auth/signup">Create a free account</Link>
            </Button>
          </div>
        </section>

        <div className="mt-8 flex items-center justify-center gap-2 text-ink-muted">
          <span className="text-xs">Built by</span>
          <Image src="/images/logo.png" alt="Techvaults" width={72} height={18} className="h-4 w-auto opacity-70" />
        </div>
      </main>
    </div>
  );
}

function Learner({ name, rank, level, streak }: { name: string; rank: string; level: number; streak: number }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line bg-surface-muted/40 px-8 py-5 sm:px-12">
      <div className="flex items-center gap-3">
        <Avatar name={name} size="md" />
        <div>
          <p className="text-sm font-semibold text-ink">{name}</p>
          <p className="text-xs text-ink-muted">
            {rank} · Level {level}
          </p>
        </div>
      </div>
      {streak > 0 && (
        <Badge tone="warning">
          <Flame /> {streak}-day streak
        </Badge>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-ink-muted [&_svg]:size-3.5">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 text-lg font-semibold text-ink tabular">{value}</dd>
    </div>
  );
}

function BigStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line p-4">
      <dt className="flex items-center gap-1.5 text-xs text-ink-muted [&_svg]:size-3.5">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-semibold text-ink tabular">{value}</dd>
    </div>
  );
}
