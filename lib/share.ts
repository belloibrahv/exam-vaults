import { randomBytes } from 'crypto';
import { ShareType } from '@prisma/client';
import { prisma } from './prisma';
import { levelProgress, rankFor } from './ranks';
import { getLearnerOverview } from './learner';

export function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export function shareUrl(token: string) {
  return `${appUrl()}/share/${token}`;
}

/** Reuse the learner's active link for the same thing; otherwise mint a new unguessable token. */
export async function getOrCreateShareLink(userId: string, type: ShareType, examAttemptId?: string) {
  const existing = await prisma.shareLink.findFirst({
    where: { userId, type, examAttemptId: examAttemptId ?? null, isActive: true },
  });
  if (existing) return existing;
  return prisma.shareLink.create({
    data: { userId, type, examAttemptId: examAttemptId ?? null, token: randomBytes(12).toString('base64url') },
  });
}

export type SharePayload =
  | {
      type: 'EXAM_RESULT';
      token: string;
      learner: { name: string; rank: string; level: number; streak: number };
      result: {
        certification: string;
        code: string;
        provider: string;
        providerSlug: string;
        score: number;
        passed: boolean;
        passingScore: number;
        correct: number;
        total: number;
        timeSpent: number;
        completedAt: string;
      };
    }
  | {
      type: 'PROGRESS';
      token: string;
      learner: { name: string; rank: string; level: number; streak: number; longestStreak: number; totalXP: number };
      progress: {
        lessonsCompleted: number;
        examsCompleted: number;
        certificationsPassed: number;
        achievements: number;
        activeDaysLast14: number;
        focus: null | { name: string; code: string; providerSlug: string; readiness: number; readinessLabel: string; bestScore: number | null };
        calendar: { date: string; actions: number }[];
      };
    };

/** Public data for a share token. Returns null for unknown or revoked links. Exposes no email or ids. */
export async function loadSharePayload(token: string): Promise<SharePayload | null> {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) return null;
  const link = await prisma.shareLink.findUnique({
    where: { token },
    include: {
      user: { select: { id: true, name: true, totalXP: true, currentStreak: true, longestStreak: true } },
      examAttempt: { include: { certification: { include: { provider: true } } } },
    },
  });
  if (!link || !link.isActive) return null;

  const lp = levelProgress(link.user.totalXP);
  const learnerBase = { name: link.user.name, rank: rankFor(lp.level).title, level: lp.level, streak: link.user.currentStreak };

  if (link.type === ShareType.EXAM_RESULT) {
    const a = link.examAttempt;
    if (!a || !a.completedAt) return null;
    return {
      type: 'EXAM_RESULT',
      token,
      learner: learnerBase,
      result: {
        certification: a.certification.name,
        code: a.certification.code,
        provider: a.certification.provider.name,
        providerSlug: a.certification.provider.slug,
        score: Math.round(a.score ?? 0),
        passed: a.passed,
        passingScore: a.passingScore ?? a.certification.passingScore,
        correct: a.correctAnswers ?? 0,
        total: a.totalQuestions,
        timeSpent: a.timeSpent ?? 0,
        completedAt: a.completedAt.toISOString(),
      },
    };
  }

  const o = await getLearnerOverview(link.user.id);
  return {
    type: 'PROGRESS',
    token,
    learner: { ...learnerBase, streak: o.user.streak, longestStreak: o.user.longestStreak, totalXP: o.user.totalXP },
    progress: {
      lessonsCompleted: o.lessonsCompleted,
      examsCompleted: o.attempts.length,
      certificationsPassed: o.tracks.filter((t) => t.passed).length,
      achievements: o.achievementCount.unlocked,
      activeDaysLast14: o.activeDaysLast14,
      focus: o.focus
        ? {
            name: o.focus.name,
            code: o.focus.code,
            providerSlug: o.focus.provider.slug,
            readiness: o.focus.readiness.score,
            readinessLabel: o.focus.readiness.label,
            bestScore: o.focus.bestScore,
          }
        : null,
      calendar: o.calendar.map((d) => ({ date: d.date, actions: d.actions })),
    },
  };
}

export function shareHeadline(p: SharePayload) {
  if (p.type === 'EXAM_RESULT') {
    const r = p.result;
    return r.passed
      ? `${p.learner.name} passed the ${r.certification} practice exam with ${r.score}%`
      : `${p.learner.name} scored ${r.score}% on the ${r.certification} practice exam`;
  }
  const f = p.progress.focus;
  return f
    ? `${p.learner.name} is ${f.readiness}% ready for ${f.name}`
    : `${p.learner.name}'s certification journey on ExamVaults`;
}

export function shareMessage(p: SharePayload) {
  if (p.type === 'EXAM_RESULT') {
    const r = p.result;
    return r.passed
      ? `I just passed the ${r.certification} (${r.code}) practice exam with ${r.score}% on ExamVaults. Discipline pays off.`
      : `Scored ${r.score}% on my ${r.certification} (${r.code}) practice exam. Reviewing every miss and going again. Accountability matters.`;
  }
  const f = p.progress.focus;
  return f
    ? `${p.progress.activeDaysLast14} active days in the last two weeks and ${f.readiness}% exam-ready for ${f.name}. Building discipline one session at a time on ExamVaults.`
    : `Building discipline for my cloud certification on ExamVaults: ${p.progress.lessonsCompleted} lessons completed so far.`;
}
