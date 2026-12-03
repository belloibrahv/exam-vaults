import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getLearnerOverview } from '@/lib/learner';
import { shareUrl } from '@/lib/share';
import DashboardLayout from '@/components/DashboardLayout';
import ProgressClient from './ProgressClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Progress' };

export default async function ProgressPage({ searchParams }: { searchParams: { share?: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');

  const [o, xp, links] = await Promise.all([
    getLearnerOverview(session.user.id),
    prisma.xpEvent.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: 'desc' }, take: 40 }),
    prisma.shareLink.findMany({
      where: { userId: session.user.id, isActive: true },
      orderBy: { createdAt: 'desc' },
      include: { examAttempt: { select: { score: true, certification: { select: { name: true } } } } },
    }),
  ]);

  return (
    <DashboardLayout user={session.user} currentPage="Progress">
      <ProgressClient
        overview={o}
        openShare={searchParams.share === '1'}
        xp={xp.map((e) => ({ id: e.id, amount: e.amount, reason: e.reason, source: e.source, createdAt: e.createdAt.toISOString() }))}
        links={links.map((l) => ({
          token: l.token,
          url: shareUrl(l.token),
          views: l.views,
          createdAt: l.createdAt.toISOString(),
          label: l.type === 'PROGRESS' ? 'Progress profile' : `${l.examAttempt?.certification.name ?? 'Exam'} · ${Math.round(l.examAttempt?.score ?? 0)}%`,
        }))}
      />
    </DashboardLayout>
  );
}
