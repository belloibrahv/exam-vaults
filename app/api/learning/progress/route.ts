import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { GamificationService, XP_VALUES } from '@/lib/gamification';
import { settleCleanDay } from '@/lib/discipline';
import { GoalType, XpSource } from '@prisma/client';

const progressSchema = z.object({
  lessonId: z.string(),
  completed: z.boolean(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { lessonId, completed } = progressSchema.parse(body);

    // Verify the lesson exists
    const lesson = await prisma.learningLesson.findUnique({
      where: { id: lessonId },
    });

    if (!lesson) {
      return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
    }

    // Read the previous state first so first-time completion is detected correctly
    const previous = await prisma.userLessonProgress.findUnique({
      where: { userId_lessonId: { userId: session.user.id, lessonId } },
      select: { completed: true },
    });
    const wasCompleted = previous?.completed ?? false;

    // A lesson can only be completed once every knowledge check in it has been attempted.
    if (completed && !wasCompleted) {
      const [checksTotal, checksAnswered] = await Promise.all([
        prisma.knowledgeCheck.count({ where: { lessonId } }),
        prisma.userKnowledgeCheckAnswer.count({ where: { userId: session.user.id, knowledgeCheck: { lessonId } } }),
      ]);
      if (checksAnswered < checksTotal) {
        return NextResponse.json(
          { error: `Answer the knowledge check first (${checksAnswered}/${checksTotal} answered).` },
          { status: 409 }
        );
      }
    }

    // Upsert user lesson progress
    const progress = await prisma.userLessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: session.user.id,
          lessonId: lessonId,
        },
      },
      update: {
        completed,
        // Keep the original completion date when re-saving a completed lesson
        ...(completed && wasCompleted ? {} : { completedAt: completed ? new Date() : null }),
      },
      create: {
        userId: session.user.id,
        lessonId: lessonId,
        completed,
        completedAt: completed ? new Date() : null,
      },
    });

    // Gamification updates if lesson is being completed for the first time
    let xpAwarded = 0;
    if (completed && !wasCompleted) {
      // Award XP for lesson completion
      await GamificationService.awardXP(
        session.user.id,
        XP_VALUES.LESSON_COMPLETED,
        `Completed lesson: ${lesson.title}`,
        XpSource.LESSON,
        lesson.id
      );
      xpAwarded = XP_VALUES.LESSON_COMPLETED;

      // Update daily goals
      await GamificationService.updateDailyGoals(session.user.id, GoalType.LESSONS_COMPLETED, 1);

      // Update streak
      await GamificationService.updateStreak(session.user.id);

      // Check for achievements and the clean-day bonus
      await GamificationService.checkAchievements(session.user.id);
      await settleCleanDay(session.user.id);
    }

    return NextResponse.json({ success: true, progress, xpAwarded });
  } catch (error) {
    console.error('Error updating lesson progress:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}