import { prisma } from './prisma';
import { titleCase } from './utils';
import { computeReadiness, type Readiness } from './readiness';
import { levelProgress, rankFor } from './ranks';
import { getActivityCalendar, getTodayMissions } from './discipline';
import { GamificationService } from './gamification';

/**
 * One loader for everything a learner's overview needs, so the dashboard,
 * progress page and share card all report the same numbers.
 */
export async function getLearnerOverview(userId: string) {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

  const [user, plan, certifications, lessonDone, attempts, kcTotal, kcCorrect, calendar, missions, rank, achievements] =
    await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { id: true, name: true, totalXP: true, currentStreak: true, longestStreak: true, lastActiveDate: true, createdAt: true },
      }),
      prisma.studyPlan.findUnique({ where: { userId } }),
      prisma.certification.findMany({
        where: { isActive: true },
        include: {
          provider: { select: { name: true, slug: true, displayName: true } },
          level: { select: { name: true, order: true } },
          _count: { select: { questions: true } },
          learningModules: { select: { _count: { select: { lessons: true } } } },
        },
        orderBy: [{ provider: { order: 'asc' } }, { level: { order: 'asc' } }, { order: 'asc' }],
      }),
      prisma.userLessonProgress.findMany({
        where: { userId, completed: true },
        select: { completedAt: true, lesson: { select: { module: { select: { certificationId: true } } } } },
      }),
      prisma.examAttempt.findMany({
        where: { userId, completedAt: { not: null } },
        orderBy: { completedAt: 'desc' },
        take: 60,
        select: {
          id: true,
          certificationId: true,
          score: true,
          passed: true,
          passingScore: true,
          correctAnswers: true,
          totalQuestions: true,
          timeSpent: true,
          completedAt: true,
          xpAwarded: true,
          certification: { select: { name: true, code: true, slug: true, provider: { select: { slug: true, name: true } } } },
        },
      }),
      prisma.userKnowledgeCheckAnswer.count({ where: { userId } }),
      prisma.userKnowledgeCheckAnswer.count({ where: { userId, isCorrect: true } }),
      getActivityCalendar(userId, 84),
      getTodayMissions(userId),
      GamificationService.getUserRank(userId),
      prisma.achievement.findMany({
        where: { isActive: true },
        include: { userAchievements: { where: { userId }, select: { unlockedAt: true } } },
        orderBy: [{ category: 'asc' }, { xpReward: 'asc' }],
      }),
    ]);

  const lessonsByCert: Record<string, number> = {};
  for (const l of lessonDone) {
    const id = l.lesson.module.certificationId;
    lessonsByCert[id] = (lessonsByCert[id] ?? 0) + 1;
  }
  const activeDaysLast14 = calendar.slice(-14).filter((d) => d.actions > 0).length;

  const tracks = certifications.map((c) => {
    const lessonsTotal = c.learningModules.reduce((s, m) => s + m._count.lessons, 0);
    const lessonsCompleted = lessonsByCert[c.id] ?? 0;
    const certAttempts = attempts.filter((a) => a.certificationId === c.id);
    const readiness: Readiness = computeReadiness({
      recentScores: certAttempts.map((a) => a.score ?? 0),
      passingScore: c.passingScore,
      lessonsCompleted,
      lessonsTotal,
      activeDaysLast14,
      knowledgeCorrect: kcCorrect,
      knowledgeTotal: kcTotal,
    });
    return {
      id: c.id,
      name: c.name,
      fullName: c.fullName,
      code: c.code,
      slug: c.slug,
      description: c.description,
      provider: c.provider,
      level: c.level,
      passingScore: c.passingScore,
      examDuration: c.examDuration,
      difficulty: c.difficulty,
      questionCount: c._count.questions,
      lessonsTotal,
      lessonsCompleted,
      attempts: certAttempts.length,
      bestScore: certAttempts.length ? Math.round(Math.max(...certAttempts.map((a) => a.score ?? 0))) : null,
      passed: certAttempts.some((a) => a.passed),
      lastActivity: certAttempts[0]?.completedAt?.toISOString() ?? null,
      readiness,
      engaged: lessonsCompleted > 0 || certAttempts.length > 0,
      locked: lessonsTotal > 0 && lessonsCompleted < lessonsTotal,
    };
  });

  // The focus track is the committed one, else the most recently worked on.
  const focus =
    tracks.find((t) => t.id === plan?.certificationId) ??
    tracks.find((t) => t.id === attempts[0]?.certificationId) ??
    [...tracks].filter((t) => t.engaged).sort((a, b) => b.lessonsCompleted - a.lessonsCompleted)[0] ??
    null;

  // Domain performance for the focus track (last 10 attempts).
  let domains: { name: string; correct: number; total: number; percent: number }[] = [];
  if (focus) {
    const answers = await prisma.answer.findMany({
      where: { examAttempt: { userId, certificationId: focus.id, completedAt: { not: null } } },
      orderBy: { createdAt: 'desc' },
      take: 900,
      select: { isCorrect: true, question: { select: { category: true, domain: { select: { name: true } } } } },
    });
    const agg: Record<string, { correct: number; total: number }> = {};
    for (const a of answers) {
      const name = a.question.domain?.name ?? prettyCategory(a.question.category);
      agg[name] ??= { correct: 0, total: 0 };
      agg[name].total++;
      if (a.isCorrect) agg[name].correct++;
    }
    domains = Object.entries(agg)
      .map(([name, v]) => ({ name, ...v, percent: Math.round((v.correct / v.total) * 100) }))
      .sort((a, b) => a.percent - b.percent);
  }

  const lp = levelProgress(user.totalXP);
  const yesterday = new Date();
  yesterday.setHours(0, 0, 0, 0);
  yesterday.setDate(yesterday.getDate() - 1);
  const streakAlive = !!user.lastActiveDate && user.lastActiveDate >= yesterday;

  const unlocked = achievements.filter((a) => a.userAchievements.length > 0);

  return {
    user: {
      id: user.id,
      name: user.name,
      totalXP: user.totalXP,
      level: lp.level,
      levelPercent: lp.percent,
      xpToNext: lp.toNext,
      rank: rankFor(lp.level),
      streak: streakAlive ? user.currentStreak : 0,
      longestStreak: user.longestStreak,
      memberSince: user.createdAt.toISOString(),
    },
    leaderboard: rank ? { position: rank.rank, of: rank.total } : null,
    plan: plan
      ? {
          certificationId: plan.certificationId,
          targetDate: plan.targetDate?.toISOString() ?? null,
          dailyMinutes: plan.dailyMinutes,
          studyDays: (plan.studyDays as number[]) ?? [],
          motivation: plan.motivation,
          pledgedAt: plan.pledgedAt?.toISOString() ?? null,
        }
      : null,
    tracks,
    focus,
    domains,
    attempts: attempts.map((a) => ({
      ...a,
      score: Math.round(a.score ?? 0),
      completedAt: a.completedAt!.toISOString(),
    })),
    knowledge: { total: kcTotal, correct: kcCorrect },
    lessonsCompleted: lessonDone.length,
    calendar,
    activeDaysLast14,
    missions: {
      missions: missions.missions,
      completed: missions.completed,
      total: missions.total,
      cleanDay: missions.cleanDay,
      checkIn: missions.checkIn
        ? {
            mindset: missions.checkIn.mindset,
            energy: missions.checkIn.energy,
            intention: missions.checkIn.intention,
            reflection: missions.checkIn.reflection,
          }
        : null,
    },
    achievements: achievements.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      icon: a.icon,
      category: a.category,
      rarity: a.rarity,
      xpReward: a.xpReward,
      unlockedAt: a.userAchievements[0]?.unlockedAt?.toISOString() ?? null,
    })),
    achievementCount: { unlocked: unlocked.length, total: achievements.length },
  };
}

export type LearnerOverview = Awaited<ReturnType<typeof getLearnerOverview>>;
export type Track = LearnerOverview['tracks'][number];

export const prettyCategory = titleCase;
