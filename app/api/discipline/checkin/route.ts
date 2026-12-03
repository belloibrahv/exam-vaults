import { NextResponse } from 'next/server';
import { z } from 'zod';
import { XpSource } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { ApiError, handler, requireUser } from '@/lib/api';
import { GamificationService, XP_VALUES } from '@/lib/gamification';
import { calendarDay, settleCleanDay } from '@/lib/discipline';

const checkInSchema = z.object({
  mindset: z.number().int().min(1).max(5),
  energy: z.number().int().min(1).max(5),
  intention: z.string().trim().min(3, 'Write one concrete outcome for today').max(280),
});

const reflectSchema = z.object({
  reflection: z.string().trim().min(3, 'Write at least a short reflection').max(1000),
});

/** Today's check-in plus the last 30 for history. */
export const GET = handler(async () => {
  const user = await requireUser();
  const since = calendarDay();
  since.setUTCDate(since.getUTCDate() - 29);
  const history = await prisma.dailyCheckIn.findMany({
    where: { userId: user.id, date: { gte: since } },
    orderBy: { date: 'desc' },
  });
  const today = history.find((c) => c.date.getTime() === calendarDay().getTime()) ?? null;
  return NextResponse.json({ today, history });
});

/** Morning mindset reset. One per day; awards XP and counts toward the streak. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const data = checkInSchema.parse(await req.json());
  const date = calendarDay();

  const existing = await prisma.dailyCheckIn.findUnique({ where: { userId_date: { userId: user.id, date } } });
  if (existing) {
    const updated = await prisma.dailyCheckIn.update({ where: { id: existing.id }, data });
    return NextResponse.json({ checkIn: updated, xpAwarded: 0 });
  }

  const checkIn = await prisma.dailyCheckIn.create({
    data: { ...data, userId: user.id, date, xpAwarded: XP_VALUES.CHECK_IN },
  });
  await GamificationService.awardXP(user.id, XP_VALUES.CHECK_IN, 'Daily mindset reset', XpSource.CHECK_IN, checkIn.id);
  await GamificationService.updateStreak(user.id);
  const clean = await settleCleanDay(user.id);

  return NextResponse.json({ checkIn, xpAwarded: XP_VALUES.CHECK_IN + clean.awarded }, { status: 201 });
});

/** Evening reflection, which closes the loop on today's intention. */
export const PATCH = handler(async (req: Request) => {
  const user = await requireUser();
  const { reflection } = reflectSchema.parse(await req.json());
  const date = calendarDay();
  const existing = await prisma.dailyCheckIn.findUnique({ where: { userId_date: { userId: user.id, date } } });
  if (!existing) throw new ApiError(409, 'Complete your mindset reset before reflecting');

  const checkIn = await prisma.dailyCheckIn.update({ where: { id: existing.id }, data: { reflection } });
  const clean = await settleCleanDay(user.id);
  return NextResponse.json({ checkIn, xpAwarded: clean.awarded });
});
