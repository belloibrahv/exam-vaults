import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { prettyCategory } from '@/lib/learner';
import { asStringArray } from '@/lib/exam';
import DashboardLayout from '@/components/DashboardLayout';
import ResultsClient from './ResultsClient';

export const dynamic = 'force-dynamic';

export default async function ResultsPage({ params, searchParams }: { params: { id: string }; searchParams: { filter?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');

  const attempt = await prisma.examAttempt.findUnique({
    where: { id: params.id },
    include: {
      certification: { include: { provider: true } },
      answers: { include: { question: { include: { domain: { select: { name: true } } } } } },
    },
  });

  if (!attempt || !attempt.completedAt) redirect('/dashboard');
  if (attempt.userId !== session.user.id && session.user.role !== 'ADMIN') redirect('/dashboard');

  // Keep the served order when we have it.
  const order = new Map(asStringArray(attempt.questionIds).map((id, i) => [id, i]));
  const answers = [...attempt.answers].sort((a, b) => (order.get(a.questionId) ?? 0) - (order.get(b.questionId) ?? 0));

  const domainAgg: Record<string, { correct: number; total: number }> = {};
  for (const a of answers) {
    const name = a.question.domain?.name ?? prettyCategory(a.question.category);
    domainAgg[name] ??= { correct: 0, total: 0 };
    domainAgg[name].total++;
    if (a.isCorrect) domainAgg[name].correct++;
  }
  const domains = Object.entries(domainAgg)
    .map(([name, v]) => ({ name, ...v, percent: Math.round((v.correct / v.total) * 100) }))
    .sort((a, b) => a.percent - b.percent);

  const previous = await prisma.examAttempt.findFirst({
    where: {
      userId: attempt.userId,
      certificationId: attempt.certificationId,
      completedAt: { not: null, lt: attempt.completedAt },
    },
    orderBy: { completedAt: 'desc' },
    select: { score: true },
  });

  return (
    <DashboardLayout user={session.user} currentPage="Exam result">
      <ResultsClient
        isOwner={attempt.userId === session.user.id}
        initialFilter={searchParams.filter === 'incorrect' ? 'incorrect' : 'all'}
        attempt={{
          id: attempt.id,
          score: Math.round(attempt.score ?? 0),
          passed: attempt.passed,
          passingScore: attempt.passingScore ?? attempt.certification.passingScore,
          correct: attempt.correctAnswers ?? 0,
          total: attempt.totalQuestions,
          timeSpent: attempt.timeSpent ?? 0,
          completedAt: attempt.completedAt.toISOString(),
          canRetakeAt: attempt.canRetakeAt?.toISOString() ?? null,
          xpAwarded: attempt.xpAwarded,
          previousScore: previous?.score != null ? Math.round(previous.score) : null,
        }}
        certification={{
          id: attempt.certification.id,
          name: attempt.certification.name,
          code: attempt.certification.code,
          slug: attempt.certification.slug,
          providerSlug: attempt.certification.provider.slug,
          providerName: attempt.certification.provider.name,
        }}
        domains={domains}
        answers={answers.map((a) => ({
          id: a.id,
          isCorrect: a.isCorrect,
          isFlagged: a.isFlagged,
          timeSpent: a.timeSpent,
          selected: asStringArray(a.selectedAnswers),
          question: {
            text: a.question.question,
            options: (Array.isArray(a.question.options) ? a.question.options : []) as { id: string; text: string }[],
            correct: asStringArray(a.question.correctAnswers),
            explanation: a.question.explanation,
            topic: a.question.domain?.name ?? prettyCategory(a.question.category),
          },
        }))}
      />
    </DashboardLayout>
  );
}
