import { NextRequest, NextResponse } from 'next/server';
import { handler, requireUser } from '@/lib/api';
import { getLeaderboard, type Period } from '@/lib/leaderboard';

export const GET = handler(async (request: NextRequest) => {
  const user = await requireUser();
  const { searchParams } = new URL(request.url);
  const p = searchParams.get('period');
  const period: Period = p === 'week' || p === 'all' ? p : 'month';
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10));

  const full = await getLeaderboard(period, 500);
  const me = full.find((e) => e.id === user.id) ?? null;
  const leaderboard = full.slice(0, limit).map((e) => ({
    rank: e.position,
    id: e.id,
    name: e.name,
    totalXP: e.xp,
    level: e.level,
    title: e.rank,
    currentStreak: e.streak,
  }));

  return NextResponse.json({
    leaderboard,
    currentUser: me ? { rank: me.position, id: me.id, name: me.name, totalXP: me.xp, level: me.level, title: me.rank, currentStreak: me.streak } : null,
    period,
    totalUsers: full.length,
  });
});
