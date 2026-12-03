import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { GamificationService, XP_VALUES } from '@/lib/gamification';
import { settleCleanDay } from '@/lib/discipline';
import { GoalType, XpSource } from '@prisma/client';

const submitAnswerSchema = z.object({
  knowledgeCheckId: z.string(),
  selectedAnswer: z.string(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const lessonId = searchParams.get('lessonId');

    if (!lessonId) {
      return NextResponse.json({ error: 'Lesson ID required' }, { status: 400 });
    }

    const knowledgeChecks = await prisma.knowledgeCheck.findMany({
      where: { lessonId },
      include: {
        userAnswers: {
          where: { userId: session.user.id },
        },
      },
      orderBy: { order: 'asc' },
    });

    // Answers and explanations are only revealed for checks the learner has already attempted.
    return NextResponse.json(
      knowledgeChecks.map(({ correctAnswer, explanation, userAnswers, ...check }) => {
        const answered = userAnswers.length > 0;
        return {
          ...check,
          userAnswers: userAnswers.map((a) => ({ selectedAnswer: a.selectedAnswer, isCorrect: a.isCorrect })),
          correctAnswer: answered ? correctAnswer : null,
          explanation: answered ? explanation : null,
        };
      })
    );
  } catch (error) {
    console.error('Error fetching knowledge checks:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { knowledgeCheckId, selectedAnswer } = submitAnswerSchema.parse(body);

    // Get the knowledge check
    const knowledgeCheck = await prisma.knowledgeCheck.findUnique({
      where: { id: knowledgeCheckId },
    });

    if (!knowledgeCheck) {
      return NextResponse.json({ error: 'Knowledge check not found' }, { status: 404 });
    }

    const isCorrect = selectedAnswer === knowledgeCheck.correctAnswer;

    // Only a correct FIRST attempt earns XP. Once the answer has been revealed,
    // retries are for practice and cannot be farmed.
    const previousAnswer = await prisma.userKnowledgeCheckAnswer.findUnique({
      where: { userId_knowledgeCheckId: { userId: session.user.id, knowledgeCheckId } },
      select: { isCorrect: true },
    });
    const firstCorrect = isCorrect && !previousAnswer;

    // Upsert user answer
    const userAnswer = await prisma.userKnowledgeCheckAnswer.upsert({
      where: {
        userId_knowledgeCheckId: {
          userId: session.user.id,
          knowledgeCheckId,
        },
      },
      // Keep a correct record once earned; a later wrong retry should not erase mastery.
      update: previousAnswer?.isCorrect ? {} : { selectedAnswer, isCorrect },
      create: {
        userId: session.user.id,
        knowledgeCheckId,
        selectedAnswer,
        isCorrect,
      },
    });

    // Gamification updates for correct answers
    if (firstCorrect) {
      await GamificationService.awardXP(
        session.user.id,
        XP_VALUES.QUIZ_CORRECT_ANSWER,
        'Correct knowledge check',
        XpSource.KNOWLEDGE_CHECK,
        knowledgeCheckId
      );

      // Update daily goals
      await GamificationService.updateDailyGoals(session.user.id, GoalType.QUIZZES_COMPLETED, 1);
    }
    // Any answered check counts as activity for streaks and today's drill mission.
    await GamificationService.updateStreak(session.user.id);
    await settleCleanDay(session.user.id);

    return NextResponse.json({
      success: true,
      isCorrect,
      xpAwarded: firstCorrect ? XP_VALUES.QUIZ_CORRECT_ANSWER : 0,
      correctAnswer: knowledgeCheck.correctAnswer,
      explanation: knowledgeCheck.explanation,
      userAnswer,
    });
  } catch (error) {
    console.error('Error submitting knowledge check answer:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}