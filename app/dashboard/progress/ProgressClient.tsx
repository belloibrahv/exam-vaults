'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Award, Copy, ExternalLink, Eye, Link2, Lock, Medal, Share2, Trash2, Zap } from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import ShareDialog from '@/components/share/ShareDialog';
import ScoreTrendChart from '@/components/dashboard/ScoreTrendChart';
import ActivityHeatmap from '@/components/dashboard/ActivityHeatmap';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, PageHeader } from '@/components/ui/misc';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { LearnerOverview } from '@/lib/learner';
import { RANKS } from '@/lib/ranks';
import { bandTone } from '@/lib/readiness';
import { cn } from '@/lib/utils';

const rarityTone = { COMMON: 'neutral', RARE: 'info', EPIC: 'brand', LEGENDARY: 'dark' } as const;

export default function ProgressClient({
  overview: o,
  xp,
  links: initialLinks,
  openShare,
}: {
  overview: LearnerOverview;
  xp: { id: string; amount: number; reason: string; source: string; createdAt: string }[];
  links: { token: string; url: string; views: number; createdAt: string; label: string }[];
  openShare: boolean;
}) {
  const router = useRouter();
  const [links, setLinks] = useState(initialLinks);
  const engaged = o.tracks.filter((t) => t.engaged);
  const message = o.focus
    ? `${o.activeDaysLast14} active days in the last two weeks and ${o.focus.readiness.score}% exam-ready for ${o.focus.name}. Building discipline one session at a time on ExamVaults.`
    : 'Building discipline for my cloud certification on ExamVaults.';

  const revoke = async (token: string) => {
    const res = await fetch(`/api/share/${token}`, { method: 'DELETE' });
    if (res.ok) {
      setLinks((l) => l.filter((x) => x.token !== token));
      toast.success('Link disabled');
      router.refresh();
    } else toast.error('Could not disable link');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accountability"
        title="Progress"
        description="The full record of your work: readiness, results, achievements and every point of XP you've earned."
        actions={
          <ShareDialog
            type="PROGRESS"
            message={message}
            defaultOpen={openShare}
            trigger={
              <Button>
                <Share2 /> Share progress
              </Button>
            }
          />
        }
      />

      {/* Identity */}
      <Card className="p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <Avatar name={o.user.name} size="xl" />
            <div>
              <h2 className="text-xl font-semibold">{o.user.name}</h2>
              <p className="text-sm text-ink-muted">
                {o.user.rank.title} · Level {o.user.level} · Member since{' '}
                {new Date(o.user.memberSince).toLocaleDateString('en', { month: 'short', year: 'numeric' })}
              </p>
              <p className="mt-1 text-sm italic text-ink-secondary">“{o.user.rank.motto}”</p>
            </div>
          </div>
          <div className="flex-1 lg:px-8">
            <div className="mb-1.5 flex justify-between text-xs text-ink-muted tabular">
              <span>{o.user.totalXP.toLocaleString()} XP</span>
              <span>{o.user.xpToNext > 0 ? `${o.user.xpToNext.toLocaleString()} to ${RANKS[o.user.level]?.title}` : 'Max rank'}</span>
            </div>
            <Progress value={o.user.levelPercent} size="lg" />
            <div className="mt-3 flex flex-wrap gap-1">
              {RANKS.map((r) => (
                <span
                  key={r.level}
                  title={`${r.title}: ${r.motto}`}
                  className={cn(
                    'rounded px-1.5 py-0.5 text-2xs font-medium',
                    r.level < o.user.level ? 'bg-ink text-white' : r.level === o.user.level ? 'bg-brand text-white' : 'bg-surface-muted text-ink-muted'
                  )}
                >
                  {r.title}
                </span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center lg:w-72 lg:shrink-0">
            <Mini label="Streak" value={o.user.streak} />
            <Mini label="Best" value={o.user.longestStreak} />
            <Mini label="Rank" value={o.leaderboard ? `#${o.leaderboard.position}` : '—'} />
          </div>
        </div>
      </Card>

      <Tabs defaultValue="readiness">
        <TabsList>
          <TabsTrigger value="readiness">Readiness</TabsTrigger>
          <TabsTrigger value="history">Exam history</TabsTrigger>
          <TabsTrigger value="achievements" id="achievements">
            Achievements
          </TabsTrigger>
          <TabsTrigger value="xp">XP ledger</TabsTrigger>
          <TabsTrigger value="links">Shared links</TabsTrigger>
        </TabsList>

        <TabsContent value="readiness" className="space-y-4">
          {engaged.length ? (
            engaged.map((t) => (
              <Card key={t.id} className="p-5 sm:p-6">
                <div className="grid gap-6 md:grid-cols-[auto,1fr,auto] md:items-center">
                  <ProgressRing value={t.readiness.score} size={96} stroke={9} tone={bandTone[t.readiness.band]}>
                    <span className="text-xl font-semibold tabular">{t.readiness.score}</span>
                  </ProgressRing>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-ink-muted">
                      <CloudProviderLogo provider={t.provider.slug} size={14} /> {t.code}
                      <Badge size="sm" tone={t.passed ? 'success' : 'neutral'}>
                        {t.passed ? 'Passed' : t.readiness.label}
                      </Badge>
                    </div>
                    <h3 className="mt-1 font-semibold text-ink">{t.name}</h3>
                    <p className="mt-1 text-sm text-ink-muted">{t.readiness.guidance}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2 md:w-80">
                    {t.readiness.components.map((c) => (
                      <div key={c.key}>
                        <div className="mb-1 flex justify-between text-2xs text-ink-muted">
                          <span className="truncate">{c.label}</span>
                          <span className="font-medium text-ink tabular">{c.value}</span>
                        </div>
                        <Progress value={c.value} size="sm" tone="ink" />
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <Card>
              <EmptyState icon={<Medal />} title="No tracks in progress" description="Start a learning path to begin measuring readiness." action={<Button asChild><Link href="/dashboard/learning">Browse learning paths</Link></Button>} />
            </Card>
          )}
          <Card>
            <CardHeader title="Consistency" description="Last 12 weeks" />
            <CardBody>
              <ActivityHeatmap days={o.calendar} />
            </CardBody>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          {o.attempts.length >= 2 && (
            <Card>
              <CardHeader title="All practice scores" description="Oldest to newest" />
              <CardBody>
                <ScoreTrendChart
                  data={[...o.attempts].reverse().map((a) => ({
                    label: new Date(a.completedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
                    score: a.score,
                    cert: a.certification.code,
                  }))}
                  passingScore={o.focus?.passingScore ?? 70}
                />
              </CardBody>
            </Card>
          )}
          <Card>
            {o.attempts.length ? (
              <ul className="divide-y divide-line">
                {o.attempts.map((a) => (
                  <li key={a.id} className="flex items-center gap-4 px-5 py-3.5 sm:px-6">
                    <CloudProviderLogo provider={a.certification.provider.slug} size={20} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{a.certification.name}</p>
                      <p className="text-xs text-ink-muted">
                        {new Date(a.completedAt).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })} · {a.correctAnswers}/{a.totalQuestions} correct
                      </p>
                    </div>
                    <Badge tone={a.passed ? 'success' : 'danger'} size="sm">
                      {a.passed ? 'Passed' : 'Not yet'}
                    </Badge>
                    <span className="w-12 text-right text-sm font-semibold tabular">{a.score}%</span>
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/exam/results/${a.id}`}>Review</Link>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Award />} title="No exams yet" description="Your full history will appear here." />
            )}
          </Card>
        </TabsContent>

        <TabsContent value="achievements">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {o.achievements.map((a) => (
              <Card key={a.id} className={cn('flex items-start gap-3 p-4', !a.unlockedAt && 'bg-surface-muted/40 shadow-none')}>
                <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line text-2xl', !a.unlockedAt && 'opacity-40 grayscale')}>
                  {a.unlockedAt ? a.icon : <Lock className="h-4 w-4 text-ink-muted" />}
                </div>
                <div className="min-w-0">
                  <p className={cn('text-sm font-medium capitalize', a.unlockedAt ? 'text-ink' : 'text-ink-muted')}>{a.name.replace(/_/g, ' ')}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{a.description}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <Badge size="sm" tone={rarityTone[a.rarity as keyof typeof rarityTone] ?? 'neutral'}>
                      {a.rarity.toLowerCase()}
                    </Badge>
                    <span className="text-2xs text-ink-muted">+{a.xpReward} XP</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="xp">
          <Card>
            {xp.length ? (
              <ul className="divide-y divide-line">
                {xp.map((e) => (
                  <li key={e.id} className="flex items-center gap-4 px-5 py-3 sm:px-6">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <Zap className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{e.reason}</p>
                      <p className="text-xs text-ink-muted">
                        {new Date(e.createdAt).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })} · {e.source.toLowerCase().replace('_', ' ')}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-success tabular">+{e.amount}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Zap />} title="No XP yet" description="Complete lessons, checks, check-ins and exams to earn XP." />
            )}
          </Card>
        </TabsContent>

        <TabsContent value="links">
          <Card>
            {links.length ? (
              <ul className="divide-y divide-line">
                {links.map((l) => (
                  <li key={l.token} className="flex flex-wrap items-center gap-4 px-5 py-3.5 sm:px-6">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted text-ink-secondary">
                      <Link2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{l.label}</p>
                      <p className="truncate text-xs text-ink-muted">{l.url}</p>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-ink-muted tabular">
                      <Eye className="h-3.5 w-3.5" /> {l.views}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Copy link"
                        onClick={() => navigator.clipboard.writeText(l.url).then(() => toast.success('Link copied'))}
                      >
                        <Copy />
                      </Button>
                      <Button asChild variant="ghost" size="icon-sm" aria-label="Open link">
                        <a href={l.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink />
                        </a>
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Disable link" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => revoke(l.token)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Share2 />} title="Nothing shared yet" description="Share a result or your progress, and the links will be listed here so you can track views or disable them." />
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-line px-2 py-3">
      <p className="text-xl font-semibold text-ink tabular">{value}</p>
      <p className="text-2xs text-ink-muted">{label}</p>
    </div>
  );
}
