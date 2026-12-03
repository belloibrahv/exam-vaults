import { prisma } from './prisma';
import { levelFromXP, rankFor } from './ranks';

export type Period = 'week' | 'month' | 'all';

export interface BoardEntry {
  position: number;
  id: string;
  name: string;
  xp: number;
  level: number;
  rank: string;
  streak: number;
}

/**
 * Week/month boards rank by XP earned in the period (from the XP ledger), so
 * new learners can compete on current effort. "All" ranks by lifetime XP.
 */
export async function getLeaderboard(period: Period, limit = 50): Promise<BoardEntry[]> {
  if (period === 'all') {
    const users = await prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: [{ totalXP: 'desc' }, { currentStreak: 'desc' }, { name: 'asc' }],
      take: limit,
      select: { id: true, name: true, totalXP: true, currentStreak: true },
    });
    return users.map((u, i) => ({
      position: i + 1,
      id: u.id,
      name: u.name,
      xp: u.totalXP,
      level: levelFromXP(u.totalXP),
      rank: rankFor(levelFromXP(u.totalXP)).title,
      streak: u.currentStreak,
    }));
  }

  const since = new Date();
  since.setDate(since.getDate() - (period === 'week' ? 7 : 30));
  const sums = await prisma.xpEvent.groupBy({
    by: ['userId'],
    where: { createdAt: { gte: since }, user: { role: 'STUDENT' } },
    _sum: { amount: true },
    orderBy: { _sum: { amount: 'desc' } },
    take: limit,
  });
  const users = await prisma.user.findMany({
    where: { id: { in: sums.map((s) => s.userId) } },
    select: { id: true, name: true, totalXP: true, currentStreak: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  return sums
    .map((s, i): BoardEntry | null => {
      const u = byId.get(s.userId);
      if (!u) return null;
      const level = levelFromXP(u.totalXP);
      const entry: BoardEntry = { position: i + 1, id: u.id, name: u.name, xp: s._sum.amount ?? 0, level, rank: rankFor(level).title, streak: u.currentStreak };
      return entry;
    })
    .filter((e): e is BoardEntry => !!e);
}
