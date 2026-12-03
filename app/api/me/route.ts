import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiError, handler, requireUser } from '@/lib/api';
import { levelProgress, rankFor } from '@/lib/ranks';
import { getTodayMissions } from '@/lib/discipline';

/** Lightweight identity + status payload used by the app shell on every page. */
export const GET = handler(async () => {
  const me = await requireUser();
  const user = await prisma.user.findUnique({
    where: { id: me.id },
    select: { id: true, name: true, email: true, role: true, totalXP: true, currentStreak: true, longestStreak: true, lastActiveDate: true },
  });
  if (!user) throw new ApiError(404, 'User not found');

  const lp = levelProgress(user.totalXP);
  const missions = user.role === 'STUDENT' ? await getTodayMissions(user.id) : null;

  // A streak is only "live" if the learner was active today or yesterday.
  const last = user.lastActiveDate ? new Date(user.lastActiveDate) : null;
  const yesterday = new Date();
  yesterday.setHours(0, 0, 0, 0);
  yesterday.setDate(yesterday.getDate() - 1);
  const streak = last && last >= yesterday ? user.currentStreak : 0;

  return NextResponse.json({
    id: user.id,
    name: user.name,
    role: user.role,
    totalXP: user.totalXP,
    level: lp.level,
    levelPercent: lp.percent,
    xpToNext: lp.toNext,
    rank: rankFor(lp.level).title,
    streak,
    longestStreak: user.longestStreak,
    missions: missions ? { completed: missions.completed, total: missions.total } : null,
  });
});
