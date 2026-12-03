import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { Crown, Flame, Trophy } from 'lucide-react';
import { authOptions } from '@/lib/auth';
import { getLeaderboard, type Period } from '@/lib/leaderboard';
import DashboardLayout from '@/components/DashboardLayout';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState, PageHeader } from '@/components/ui/misc';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Leaderboard' };

const PERIODS: { key: Period; label: string }[] = [
  { key: 'week', label: 'This week' },
  { key: 'month', label: '30 days' },
  { key: 'all', label: 'All time' },
];

export default async function LeaderboardPage({ searchParams }: { searchParams: { period?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');
  const period: Period = searchParams.period === 'month' || searchParams.period === 'all' ? searchParams.period : 'week';
  const board = await getLeaderboard(period, 50);
  const me = board.find((e) => e.id === session.user.id);
  const podium = board.slice(0, 3);

  return (
    <DashboardLayout user={session.user} currentPage="Leaderboard">
      <PageHeader
        eyebrow="Healthy competition"
        title="Leaderboard"
        description="Ranked by XP earned through verified work: lessons, checks, check-ins and exams. Effort is the only currency."
        actions={
          <div className="flex gap-1 rounded-lg bg-surface-muted p-1">
            {PERIODS.map((p) => (
              <Link
                key={p.key}
                href={`/dashboard/leaderboard?period=${p.key}`}
                className={cn('rounded-md px-3 py-1.5 text-xs font-medium transition-colors', period === p.key ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink')}
              >
                {p.label}
              </Link>
            ))}
          </div>
        }
      />

      {board.length === 0 ? (
        <Card className="mt-8">
          <EmptyState icon={<Trophy />} title="No activity in this period yet" description="Be the first on the board. Complete a lesson or check-in today." />
        </Card>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[podium[1], podium[0], podium[2]].map((e, i) =>
              e ? (
                <Card key={e.id} className={cn('flex flex-col items-center p-6 text-center', i === 1 && 'sm:-mt-4 border-brand/30 shadow-raised', e.id === session.user.id && 'ring-2 ring-brand')}>
                  <div className="relative">
                    <Avatar name={e.name} size="lg" />
                    {e.position === 1 && <Crown className="absolute -top-4 left-1/2 h-5 w-5 -translate-x-1/2 text-[#D97706]" />}
                  </div>
                  <Badge tone={e.position === 1 ? 'brand' : 'neutral'} className="mt-3">
                    #{e.position}
                  </Badge>
                  <p className="mt-2 font-semibold text-ink">{e.name}</p>
                  <p className="text-xs text-ink-muted">
                    {e.rank} · L{e.level}
                  </p>
                  <p className="mt-3 text-2xl font-semibold tabular">{e.xp.toLocaleString()}</p>
                  <p className="text-2xs text-ink-muted">XP</p>
                </Card>
              ) : (
                <div key={i} className="hidden sm:block" />
              )
            )}
          </div>

          <Card className="mt-6 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-muted/50 text-left text-xs text-ink-muted">
                  <th className="w-16 px-5 py-2.5 font-medium">#</th>
                  <th className="px-3 py-2.5 font-medium">Learner</th>
                  <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Rank</th>
                  <th className="px-3 py-2.5 text-right font-medium">Streak</th>
                  <th className="px-5 py-2.5 text-right font-medium">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {board.map((e) => (
                  <tr key={e.id} className={cn(e.id === session.user.id ? 'bg-brand-soft/50' : 'hover:bg-surface-muted/40')}>
                    <td className="px-5 py-3 font-semibold text-ink-muted tabular">{e.position}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={e.name} size="sm" />
                        <span className="font-medium text-ink">
                          {e.name}
                          {e.id === session.user.id && <span className="ml-2 text-xs font-normal text-brand">You</span>}
                        </span>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 text-ink-muted sm:table-cell">
                      {e.rank} · L{e.level}
                    </td>
                    <td className="px-3 py-3 text-right tabular">
                      <span className={cn('inline-flex items-center gap-1', e.streak ? 'text-[#C2410C]' : 'text-ink-muted')}>
                        <Flame className="h-3.5 w-3.5" /> {e.streak}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-ink tabular">{e.xp.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          {!me && <p className="mt-4 text-center text-sm text-ink-muted">You&apos;re not on this board yet. One lesson today changes that.</p>}
        </>
      )}
    </DashboardLayout>
  );
}
