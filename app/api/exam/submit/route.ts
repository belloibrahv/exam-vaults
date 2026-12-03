import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ProgressStatus, XpSource } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { ApiError, handler, requireUser } from '@/lib/api';
import { GamificationService, XP_VALUES } from '@/lib/gamification';
import { RETAKE_COOLDOWN_MS, asStringArray, isAnswerCorrect } from '@/lib/exam';
import { settleCleanDay } from '@/lib/discipline';

const submitSchema = z.object({
  examAttemptId: z.string().min(1),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedAnswers: z.array(z.string()).max(10),
        flagged: z.boolean().optional(),
        timeSpent: z.number().int().min(0).max(24 * 3600).optional(),
      })
    )
    .max(200),
  timeSpent: z.number().int().min(0).max(24 * 3600),
});

/**
 * Grades an exam entirely on the server.
 * The client only sends what the learner selected; correct answers never
 * leave the database until the attempt is complete.
 */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const body = submitSchema.parse(await req.json());

  const attempt = await prisma.examAttempt.findUnique({
    where: { id: body.examAttemptId },
    include: { certification: { select: { id: true, name: true, passingScore: true } } },
  });

  if (!attempt || attempt.userId !== user.id) throw new ApiError(404, 'Exam attempt not found');
  if (attempt.completedAt) throw new ApiError(409, 'This exam has already been submitted');

  // Only grade questions that were actually served for this attempt.
  const servedIds = asStringArray(attempt.questionIds);
  const servedSet = new Set(servedIds);
  const submitted = new Map(body.answers.filter((a) => servedSet.has(a.questionId)).map((a) => [a.questionId, a]));

  const questions = await prisma.question.findMany({
    where: { id: { in: servedIds }, certificationId: attempt.certificationId },
    select: { id: true, correctAnswers: true, domainId: true },
  });
  if (questions.length === 0) throw new ApiError(400, 'No gradable questions for this attempt');

  let correctCount = 0;
  const answerRecords = questions.map((q) => {
    const a = submitted.get(q.id);
    const selected = a?.selectedAnswers ?? [];
    const isCorrect = isAnswerCorrect(selected, asStringArray(q.correctAnswers));
    if (isCorrect) correctCount++;
    return {
      examAttemptId: attempt.id,
      questionId: q.id,
      selectedAnswers: selected,
      isCorrect,
      isFlagged: a?.flagged ?? false,
      timeSpent: a?.timeSpent ?? null,
    };
  });

  const totalQuestions = questions.length;
  const score = (correctCount / totalQuestions) * 100;
  const passingScore = attempt.passingScore ?? attempt.certification.passingScore ?? 70;
  const passed = score >= passingScore;
  const completedAt = new Date();
  // Never trust a client clock beyond the time actually elapsed.
  const elapsed = Math.round((completedAt.getTime() - attempt.startedAt.getTime()) / 1000);
  const timeSpent = Math.min(body.timeSpent, elapsed);

  // XP: participation + performance bonus + pass bonus (first pass per certification only).
  const previousPass = await prisma.examAttempt.findFirst({
    where: { userId: user.id, certificationId: attempt.certificationId, passed: true },
    select: { id: true },
  });
  const xp =
    XP_VALUES.EXAM_COMPLETED +
    Math.floor(score / 10) * XP_VALUES.EXAM_SCORE_BONUS_PER_10 +
    (passed && !previousPass ? XP_VALUES.EXAM_PASSED : 0);

  // Atomic write: the attempt can only be completed once.
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.examAttempt.updateMany({
      where: { id: attempt.id, completedAt: null },
      data: {
        completedAt,
        timeSpent,
        score,
        correctAnswers: correctCount,
        totalQuestions,
        passed,
        passingScore,
        canRetakeAt: passed ? null : new Date(completedAt.getTime() + RETAKE_COOLDOWN_MS),
        xpAwarded: xp,
      },
    });
    if (result.count === 0) throw new ApiError(409, 'This exam has already been submitted');

    await tx.answer.createMany({ data: answerRecords });

    // Roll up certification progress.
    const existing = await tx.userProgress.findUnique({
      where: { userId_certificationId: { userId: user.id, certificationId: attempt.certificationId } },
    });
    const bestScore = Math.max(existing?.bestScore ?? 0, score);
    const status = passed || existing?.status === ProgressStatus.PASSED ? ProgressStatus.PASSED : ProgressStatus.IN_PROGRESS;
    await tx.userProgress.upsert({
      where: { userId_certificationId: { userId: user.id, certificationId: attempt.certificationId } },
      create: {
        userId: user.id,
        certificationId: attempt.certificationId,
        status,
        attemptCount: 1,
        bestScore,
        lastAttemptDate: completedAt,
        totalTimeSpent: timeSpent,
      },
      update: {
        status,
        attemptCount: { increment: 1 },
        bestScore,
        lastAttemptDate: completedAt,
        totalTimeSpent: { increment: timeSpent },
      },
    });
    return result.count;
  });

  // Gamification side-effects run after the commit; failures here must not lose the result.
  let reward: Awaited<ReturnType<typeof GamificationService.awardXP>> | null = null;
  if (updated) {
    try {
      reward = await GamificationService.awardXP(
        user.id,
        xp,
        `${passed ? 'Passed' : 'Completed'} ${attempt.certification.name} practice exam (${Math.round(score)}%)`,
        XpSource.EXAM,
        attempt.id
      );
      await GamificationService.updateStreak(user.id);
      await GamificationService.checkAchievements(user.id);
      await settleCleanDay(user.id);
    } catch (e) {
      console.error('[exam/submit] gamification failed', e);
    }
  }

  return NextResponse.json({
    success: true,
    score,
    passed,
    passingScore,
    correctCount,
    totalQuestions,
    xpAwarded: xp,
    leveledUp: reward?.leveledUp ?? false,
    level: reward?.newLevel,
  });
});
