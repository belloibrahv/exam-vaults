import { XpSource } from '@prisma/client';
import { prisma } from './prisma';
import { GamificationService, XP_VALUES } from './gamification';

/**
 * Discipline engine: daily missions, activity history and "clean day" rewards.
 * A clean day = every mission completed. Missions are derived from real
 * activity, so they can't be ticked off without doing the work.
 */

export const MISSION_TARGETS = {
  knowledgeChecks: 5,
} as const;

/** Midnight (server-local calendar day) expressed as a UTC date, for @db.Date columns. */
export function calendarDay(d: Date = new Date()): Date {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

/** Start of the current server-local day, for comparing DateTime columns. */
export function startOfLocalDay(d: Date = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface Mission {
  key: 'check-in' | 'learn' | 'drill' | 'reflect';
  title: string;
  description: string;
  done: boolean;
  progress?: { current: number; target: number };
  href?: string;
  xp: number;
}

export async function getTodayMissions(userId: string) {
  const since = startOfLocalDay();
  const [checkIn, lessonsToday, checksToday, examsToday, cleanDayAwarded] = await Promise.all([
    prisma.dailyCheckIn.findUnique({ where: { userId_date: { userId, date: calendarDay() } } }),
    prisma.userLessonProgress.count({ where: { userId, completed: true, completedAt: { gte: since } } }),
    prisma.userKnowledgeCheckAnswer.count({ where: { userId, createdAt: { gte: since } } }),
    prisma.examAttempt.count({ where: { userId, completedAt: { gte: since } } }),
    prisma.xpEvent.findFirst({
      where: { userId, source: XpSource.MISSION, createdAt: { gte: since } },
      select: { id: true },
    }),
  ]);

  const drillDone = checksToday >= MISSION_TARGETS.knowledgeChecks || examsToday > 0;

  const missions: Mission[] = [
    {
      key: 'check-in',
      title: 'Mindset reset',
      description: 'Rate your focus and commit to one outcome for today.',
      done: !!checkIn,
      xp: XP_VALUES.CHECK_IN,
    },
    {
      key: 'learn',
      title: 'Complete a lesson',
      description: 'Move your learning path forward by one lesson.',
      done: lessonsToday > 0,
      progress: { current: Math.min(lessonsToday, 1), target: 1 },
      href: '/dashboard/learning',
      xp: XP_VALUES.LESSON_COMPLETED,
    },
    {
      key: 'drill',
      title: 'Drill under pressure',
      description: `Answer ${MISSION_TARGETS.knowledgeChecks} knowledge checks or finish a practice exam.`,
      done: drillDone,
      progress: {
        current: examsToday > 0 ? MISSION_TARGETS.knowledgeChecks : Math.min(checksToday, MISSION_TARGETS.knowledgeChecks),
        target: MISSION_TARGETS.knowledgeChecks,
      },
      href: '/dashboard/learning',
      xp: XP_VALUES.QUIZ_CORRECT_ANSWER * MISSION_TARGETS.knowledgeChecks,
    },
    {
      key: 'reflect',
      title: 'Close the loop',
      description: 'Write one line: what you learned and what you will fix tomorrow.',
      done: !!checkIn?.reflection,
      xp: 0,
    },
  ];

  const completed = missions.filter((m) => m.done).length;
  return {
    missions,
    completed,
    total: missions.length,
    cleanDay: completed === missions.length,
    cleanDayAwarded: !!cleanDayAwarded,
    checkIn,
  };
}

/** Award the clean-day bonus once per day when every mission is complete. */
export async function settleCleanDay(userId: string) {
  const state = await getTodayMissions(userId);
  if (state.cleanDay && !state.cleanDayAwarded) {
    await GamificationService.awardXP(userId, XP_VALUES.CLEAN_DAY, 'Clean day: all missions complete', XpSource.MISSION);
    return { awarded: XP_VALUES.CLEAN_DAY };
  }
  return { awarded: 0 };
}

/**
 * Activity per day for the last `days` days, merged from every source of
 * real work so historical data shows up even before the XP ledger existed.
 */
export async function getActivityCalendar(userId: string, days = 84) {
  const since = startOfLocalDay();
  since.setDate(since.getDate() - (days - 1));

  const [xp, lessons, exams, checkIns] = await Promise.all([
    prisma.xpEvent.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true, amount: true } }),
    prisma.userLessonProgress.findMany({
      where: { userId, completed: true, completedAt: { gte: since } },
      select: { completedAt: true },
    }),
    prisma.examAttempt.findMany({ where: { userId, completedAt: { gte: since } }, select: { completedAt: true } }),
    prisma.dailyCheckIn.findMany({ where: { userId, date: { gte: calendarDay(since) } }, select: { date: true } }),
  ]);

  const map: Record<string, { xp: number; actions: number }> = {};
  const bump = (d: Date | null, xpAmt = 0) => {
    if (!d) return;
    const k = dayKey(d);
    map[k] ??= { xp: 0, actions: 0 };
    map[k].actions += 1;
    map[k].xp += xpAmt;
  };
  xp.forEach((e) => bump(e.createdAt, e.amount));
  lessons.forEach((l) => bump(l.completedAt));
  exams.forEach((e) => bump(e.completedAt));
  // @db.Date values come back as UTC midnight; read their UTC parts.
  checkIns.forEach((c) => bump(new Date(c.date.getUTCFullYear(), c.date.getUTCMonth(), c.date.getUTCDate())));

  const out: { date: string; xp: number; actions: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const k = dayKey(d);
    out.push({ date: k, xp: map[k]?.xp ?? 0, actions: map[k]?.actions ?? 0 });
  }
  return out;
}

/** XP earned per day for the last 7 days (for the weekly momentum chart). */
export function weeklyFromCalendar(calendar: { date: string; xp: number; actions: number }[]) {
  return calendar.slice(-7);
}
