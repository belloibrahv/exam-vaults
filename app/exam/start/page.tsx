import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { shuffleArray, titleCase } from '@/lib/utils';
import { RETAKE_COOLDOWN_MS, asStringArray, examSizeFor, timeLimitSeconds } from '@/lib/exam';
import ExamInterface, { type ClientQuestion } from '../ExamInterface';
import ExamGate from '../ExamGate';

export const dynamic = 'force-dynamic';

type Option = { id: string; text: string };

function isOption(value: unknown): value is Option {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Option).id === 'string' &&
    typeof (value as Option).text === 'string'
  );
}

interface PoolQuestion {
  id: string;
  difficulty: string;
}

/** Weighted selection: 40% hard, 45% medium, remainder easy, backfilled from what is left. */
function selectQuestionIds(pool: PoolQuestion[], target: number): string[] {
  if (pool.length <= target) return shuffleArray(pool).map((q) => q.id);
  const by = (d: string) => shuffleArray(pool.filter((q) => q.difficulty === d));
  const hard = by('HARD');
  const medium = by('MEDIUM');
  const easy = by('EASY');
  const hardTarget = Math.round(target * 0.4);
  const mediumTarget = Math.round(target * 0.45);
  const selected = [
    ...hard.splice(0, hardTarget),
    ...medium.splice(0, mediumTarget),
    ...easy.splice(0, Math.max(0, target - hardTarget - mediumTarget)),
  ];
  if (selected.length < target) {
    selected.push(...shuffleArray([...hard, ...medium, ...easy]).slice(0, target - selected.length));
  }
  return shuffleArray(selected).map((q) => q.id);
}

export default async function StartExamPage({ searchParams }: { searchParams: { certificationId?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');
  if (session.user.role === 'ADMIN') redirect('/admin');

  const certificationId = searchParams.certificationId;
  if (!certificationId) redirect('/dashboard');

  const certification = await prisma.certification.findUnique({
    where: { id: certificationId },
    include: { provider: true, level: true },
  });
  if (!certification) redirect('/dashboard');

  const userId = session.user.id;
  const shell = { user: session.user, certification };

  // Mastery lock: the learning path must be complete before full practice exams.
  const [lessonsTotal, lessonsDone] = await Promise.all([
    prisma.learningLesson.count({ where: { module: { certificationId } } }),
    prisma.userLessonProgress.count({
      where: { userId, completed: true, lesson: { module: { certificationId } } },
    }),
  ]);
  if (lessonsTotal > 0 && lessonsDone < lessonsTotal) {
    return <ExamGate {...shell} reason="locked" lessonsDone={lessonsDone} lessonsTotal={lessonsTotal} />;
  }

  const lastAttempt = await prisma.examAttempt.findFirst({
    where: { userId, certificationId },
    orderBy: { startedAt: 'desc' },
  });

  // Cooldown after a failed attempt.
  if (lastAttempt?.completedAt && !lastAttempt.passed) {
    const retakeAt = lastAttempt.canRetakeAt ?? new Date(lastAttempt.completedAt.getTime() + RETAKE_COOLDOWN_MS);
    if (retakeAt > new Date()) {
      return (
        <ExamGate
          {...shell}
          reason="cooldown"
          retakeAt={retakeAt.toISOString()}
          lastAttemptId={lastAttempt.id}
          lastScore={Math.round(lastAttempt.score ?? 0)}
        />
      );
    }
  }

  // Resume an in-progress attempt that is still within its time limit (e.g. after a refresh).
  let attempt = null as null | { id: string; questionIds: string[]; timeLimit: number; startedAt: Date };
  if (lastAttempt && !lastAttempt.completedAt && lastAttempt.timeLimit) {
    const ids = asStringArray(lastAttempt.questionIds);
    const expiresAt = lastAttempt.startedAt.getTime() + lastAttempt.timeLimit * 1000;
    if (ids.length && expiresAt > Date.now()) {
      attempt = { id: lastAttempt.id, questionIds: ids, timeLimit: lastAttempt.timeLimit, startedAt: lastAttempt.startedAt };
    }
  }

  if (!attempt) {
    const pool = await prisma.question.findMany({
      where: { certificationId },
      select: { id: true, difficulty: true },
    });
    if (pool.length === 0) {
      return <ExamGate {...shell} reason="empty" />;
    }
    const target = Math.min(examSizeFor(certification.level.name), pool.length);
    const questionIds = selectQuestionIds(
      pool.map((q) => ({ id: q.id, difficulty: String(q.difficulty) })),
      target
    );
    const timeLimit = timeLimitSeconds(certification, questionIds.length);
    const created = await prisma.examAttempt.create({
      data: {
        userId,
        certificationId,
        totalQuestions: questionIds.length,
        questionIds,
        timeLimit,
        passingScore: certification.passingScore,
      },
    });
    attempt = { id: created.id, questionIds, timeLimit, startedAt: created.startedAt };
  }

  const rows = await prisma.question.findMany({
    where: { id: { in: attempt.questionIds } },
    include: { domain: { select: { name: true } } },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));

  // Answers and explanations are deliberately NOT sent to the browser.
  const questions: ClientQuestion[] = attempt.questionIds
    .map((id) => byId.get(id))
    .filter((q): q is NonNullable<typeof q> => !!q)
    .map((q) => ({
      id: q.id,
      question: q.question,
      options: shuffleArray(Array.isArray(q.options) ? q.options.filter(isOption) : []),
      selectCount: Math.max(1, asStringArray(q.correctAnswers).length),
      topic: q.domain?.name ?? titleCase(q.category),
      difficulty: String(q.difficulty),
    }));

  return (
    <ExamInterface
      examAttemptId={attempt.id}
      questions={questions}
      certification={{
        name: certification.name,
        code: certification.code,
        providerSlug: certification.provider.slug,
        passingScore: certification.passingScore,
      }}
      timeLimit={attempt.timeLimit}
      startedAt={attempt.startedAt.toISOString()}
    />
  );
}
