import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Share2,
  Target,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { authOptions } from '@/lib/auth';
import { getLearnerOverview } from '@/lib/learner';
import DashboardLayout from '@/components/DashboardLayout';
import DashboardError from './DashboardError';
import ReadinessCard from '@/components/dashboard/ReadinessCard';
import MissionsCard from '@/components/discipline/MissionsCard';
import ScoreTrendChart from '@/components/dashboard/ScoreTrendChart';
import ActivityHeatmap from '@/components/dashboard/ActivityHeatmap';
import WeeklyBars from '@/components/dashboard/WeeklyBars';
import TrackCard from '@/components/dashboard/TrackCard';
import ShareDialog from '@/components/share/ShareDialog';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState, StatTile } from '@/components/ui/misc';
import { Progress } from '@/components/ui/progress';
import { cn, formatTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');
  if (session.user.role === 'ADMIN') redirect('/admin');

  let o;
  try {
    o = await getLearnerOverview(session.user.id);
  } catch (error) {
    console.error('[Dashboard] Failed to load overview:', error);
    const msg = error instanceof Error ? error.message : '';
    if (/connect|timeout|ENOTFOUND/i.test(msg)) return <DashboardError type="connection" />;
    if (/relation|column|table/i.test(msg)) return <DashboardError type="schema" />;
    return <DashboardError type="general" errorDetails={msg} />;
  }

  const firstName = o.user.name.split(' ')[0];
  const daysToTarget = o.plan?.targetDate ? Math.ceil((new Date(o.plan.targetDate).getTime() - Date.now()) / 86_400_000) : null;
  const committedTrack = o.tracks.find((t) => t.id === o.plan?.certificationId);
  const myTracks = o.tracks.filter((t) => t.engaged || t.id === o.plan?.certificationId).slice(0, 6);
  const suggested = myTracks.length ? [] : o.tracks.filter((t) => t.level.name === 'Foundational').slice(0, 3);
  const week = o.calendar.slice(-7);
  const weekXP = week.reduce((s, d) => s + d.xp, 0);
  const activeThisWeek = week.filter((d) => d.actions > 0).length;

  const trendSource = (o.focus ? o.attempts.filter((a) => a.certificationId === o.focus!.id) : o.attempts).slice(0, 12).reverse();
  const trend = trendSource.map((a) => ({
    label: new Date(a.completedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    score: a.score,
    cert: a.certification.code,
  }));

  const progressMessage = o.focus
    ? `${o.activeDaysLast14} active days in the last two weeks and ${o.focus.readiness.score}% exam-ready for ${o.focus.name}. Building discipline one session at a time on ExamVaults.`
    : `Building discipline for my cloud certification on ExamVaults.`;

  return (
    <DashboardLayout user={session.user} currentPage="Overview">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm text-ink-muted">
              {new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">
              {greeting()}, {firstName}.
            </h1>
            <p className="mt-1 text-sm text-ink-muted sm:text-[15px]">
              {o.missions.cleanDay
                ? 'Clean day secured. Discipline compounds.'
                : o.user.streak > 0
                  ? `You're on a ${o.user.streak}-day streak. Protect it today.`
                  : 'Every streak starts with one session. Make it today.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ShareDialog
              type="PROGRESS"
              message={progressMessage}
              trigger={
                <Button variant="secondary">
                  <Share2 /> Share progress
                </Button>
              }
            />
            <Button asChild>
              <Link href="/dashboard/exams">
                <ClipboardCheck /> Practice exams
              </Link>
            </Button>
          </div>
        </div>

        {/* Commitment banner */}
        {!o.plan?.pledgedAt ? (
          <div className="flex flex-col gap-4 rounded-xl border border-ink bg-ink p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-white">Make it official. Commit to a target.</p>
                <p className="mt-0.5 text-sm text-white/70">
                  Learners with a written goal and a date are far more likely to sit, and pass, the exam. Takes 2 minutes.
                </p>
              </div>
            </div>
            <Button asChild className="shrink-0 bg-white text-ink hover:bg-white/90">
              <Link href="/dashboard/commitment">
                Set my commitment <ArrowRight />
              </Link>
            </Button>
          </div>
        ) : (
          committedTrack &&
          daysToTarget !== null && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-line bg-surface px-5 py-3.5 text-sm shadow-card">
              <span className="flex items-center gap-2 font-medium text-ink">
                <CalendarClock className="h-4 w-4 text-brand" />
                {daysToTarget > 0 ? `${daysToTarget} days to your ${committedTrack.code} target` : daysToTarget === 0 ? `${committedTrack.code} target is today` : `${committedTrack.code} target date has passed`}
              </span>
              <span className="text-ink-muted">
                Commitment: {o.plan.dailyMinutes} min/day, {o.plan.studyDays.length} days/week
              </span>
              <Link href="/dashboard/commitment" className="ml-auto text-sm font-medium text-brand hover:underline">
                Edit plan
              </Link>
            </div>
          )
        )}

        {/* Readiness + missions */}
        <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
          <div className="xl:col-span-2">
            <ReadinessCard focus={o.focus} />
          </div>
          <MissionsCard
            missions={o.missions.missions}
            completed={o.missions.completed}
            total={o.missions.total}
            checkIn={o.missions.checkIn}
          />
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile
            label="Current streak"
            value={
              <span className="flex items-center gap-1.5">
                {o.user.streak}
                <Flame className={cn('h-5 w-5', o.user.streak ? 'text-[#F97316]' : 'text-ink-muted')} />
              </span>
            }
            hint={`Best: ${o.user.longestStreak} day${o.user.longestStreak === 1 ? '' : 's'}`}
          />
          <StatTile label="XP this week" value={weekXP.toLocaleString()} icon={<Zap />} hint={`${activeThisWeek}/7 active days`} />
          <StatTile label="Lessons completed" value={o.lessonsCompleted} icon={<BookOpen />} hint={`${o.knowledge.correct}/${o.knowledge.total} checks correct`} />
          <StatTile
            label="Leaderboard"
            value={o.leaderboard ? `#${o.leaderboard.position}` : '—'}
            icon={<Trophy />}
            hint={o.leaderboard ? `of ${o.leaderboard.of} learners` : undefined}
          />
        </div>

        {/* Trend + domains */}
        <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
          <Card className="xl:col-span-2">
            <CardHeader
              title="Practice score trend"
              description={o.focus ? `${o.focus.name} · last ${trend.length} attempt${trend.length === 1 ? '' : 's'}` : 'All certifications'}
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/dashboard/progress">
                    Details <ArrowRight />
                  </Link>
                </Button>
              }
            />
            <CardBody>
              {trend.length >= 2 ? (
                <ScoreTrendChart data={trend} passingScore={o.focus?.passingScore ?? 70} />
              ) : (
                <EmptyState
                  icon={<ClipboardCheck />}
                  title={trend.length === 1 ? 'One attempt so far' : 'No practice exams yet'}
                  description="Your trend appears after two attempts. Measure, don't guess."
                  className="py-10"
                />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Focus areas" description="Domains ranked weakest first" />
            <CardBody className="space-y-4">
              {o.domains.length ? (
                o.domains.slice(0, 5).map((d) => {
                  const pass = o.focus?.passingScore ?? 70;
                  return (
                    <div key={d.name}>
                      <div className="mb-1.5 flex justify-between gap-3 text-sm">
                        <span className="truncate text-ink">{d.name}</span>
                        <span className={cn('shrink-0 font-semibold tabular', d.percent >= pass ? 'text-success' : 'text-danger')}>{d.percent}%</span>
                      </div>
                      <Progress value={d.percent} size="sm" tone={d.percent >= pass ? 'success' : d.percent >= pass - 15 ? 'warning' : 'danger'} />
                    </div>
                  );
                })
              ) : (
                <EmptyState icon={<Target />} title="No domain data yet" description="Complete a practice exam to see where to focus." className="py-8" />
              )}
            </CardBody>
          </Card>
        </div>

        {/* Consistency + achievements */}
        <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
          <Card className="xl:col-span-2">
            <CardHeader title="Consistency" description={`${o.activeDaysLast14} of the last 14 days active`} />
            <CardBody className="grid gap-6 md:grid-cols-[minmax(0,1fr),200px] md:items-end [&>*]:min-w-0">
              <ActivityHeatmap days={o.calendar} />
              <div>
                <p className="mb-2 text-xs text-ink-muted">This week</p>
                <WeeklyBars days={week} />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Achievements"
              description={`${o.achievementCount.unlocked} of ${o.achievementCount.total} unlocked`}
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/dashboard/progress#achievements">All</Link>
                </Button>
              }
            />
            <CardBody>
              <div className="grid grid-cols-4 gap-2">
                {[...o.achievements]
                  .sort((a, b) => Number(!!b.unlockedAt) - Number(!!a.unlockedAt))
                  .slice(0, 8)
                  .map((a) => (
                    <div
                      key={a.id}
                      title={`${a.description}${a.unlockedAt ? '' : ' (locked)'}`}
                      className={cn(
                        'flex aspect-square items-center justify-center rounded-xl border text-2xl',
                        a.unlockedAt ? 'border-line bg-surface' : 'border-dashed border-line bg-surface-muted/50 opacity-40 grayscale'
                      )}
                    >
                      {a.icon}
                    </div>
                  ))}
              </div>
              {o.achievements.length === 0 && <p className="text-sm text-ink-muted">Achievements will appear here.</p>}
            </CardBody>
          </Card>
        </div>

        {/* Tracks */}
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="t-title">{myTracks.length ? 'Your tracks' : 'Recommended starting points'}</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                {myTracks.length ? 'Certifications you are working towards.' : 'Foundational certifications build the base for everything else.'}
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/exams">
                All certifications <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(myTracks.length ? myTracks : suggested).map((t) => (
              <TrackCard key={t.id} track={t} committed={t.id === o.plan?.certificationId} />
            ))}
          </div>
        </section>

        {/* Recent attempts */}
        <Card>
          <CardHeader title="Recent practice exams" icon={<Award />} />
          {o.attempts.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-line bg-surface-muted/50 text-left text-xs text-ink-muted">
                    <th className="px-5 py-2.5 font-medium sm:px-6">Certification</th>
                    <th className="px-3 py-2.5 font-medium">Result</th>
                    <th className="px-3 py-2.5 text-right font-medium">Score</th>
                    <th className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">Time</th>
                    <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">Date</th>
                    <th className="px-5 py-2.5 sm:px-6" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {o.attempts.slice(0, 6).map((a) => (
                    <tr key={a.id} className="transition-colors hover:bg-surface-muted/40">
                      <td className="px-5 py-3 sm:px-6">
                        <div className="flex items-center gap-2.5">
                          <CloudProviderLogo provider={a.certification.provider.slug} size={18} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{a.certification.name}</p>
                            <p className="text-xs text-ink-muted">{a.certification.code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={a.passed ? 'success' : 'danger'} size="sm">
                          {a.passed ? <CheckCircle2 /> : <XCircle />}
                          {a.passed ? 'Passed' : 'Not yet'}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-ink tabular">{a.score}%</td>
                      <td className="hidden px-3 py-3 text-right text-ink-muted tabular sm:table-cell">{formatTime(a.timeSpent ?? 0)}</td>
                      <td className="hidden px-3 py-3 text-right text-ink-muted md:table-cell">
                        {new Date(a.completedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                      </td>
                      <td className="px-5 py-3 text-right sm:px-6">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/exam/results/${a.id}`}>Review</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<ClipboardCheck />} title="No attempts yet" description="When your learning path is complete, sit a full practice exam under real conditions." />
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
