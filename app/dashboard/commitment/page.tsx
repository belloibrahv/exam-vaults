import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calendarDay } from '@/lib/discipline';
import DashboardLayout from '@/components/DashboardLayout';
import { PageHeader } from '@/components/ui/misc';
import CommitmentClient from './CommitmentClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Commitment' };

export default async function CommitmentPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');

  const since = calendarDay();
  since.setUTCDate(since.getUTCDate() - 29);

  const [plan, certifications, checkIns] = await Promise.all([
    prisma.studyPlan.findUnique({ where: { userId: session.user.id } }),
    prisma.certification.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true, provider: { select: { name: true, slug: true } }, level: { select: { name: true, order: true } } },
      orderBy: [{ provider: { order: 'asc' } }, { level: { order: 'asc' } }, { order: 'asc' }],
    }),
    prisma.dailyCheckIn.findMany({ where: { userId: session.user.id, date: { gte: since } }, orderBy: { date: 'desc' } }),
  ]);

  return (
    <DashboardLayout user={session.user} currentPage="Commitment">
      <PageHeader
        eyebrow="Mindset & accountability"
        title="Your commitment"
        description="Readiness starts with a decision. Set your target, choose your cadence, and sign the code you will hold yourself to."
      />
      <CommitmentClient
        certifications={certifications}
        plan={
          plan
            ? {
                certificationId: plan.certificationId,
                targetDate: plan.targetDate?.toISOString().slice(0, 10) ?? '',
                dailyMinutes: plan.dailyMinutes,
                studyDays: (plan.studyDays as number[]) ?? [],
                motivation: plan.motivation ?? '',
                pledgedAt: plan.pledgedAt?.toISOString() ?? null,
              }
            : null
        }
        checkIns={checkIns.map((c) => ({
          date: c.date.toISOString().slice(0, 10),
          mindset: c.mindset,
          energy: c.energy,
          intention: c.intention,
          reflection: c.reflection,
        }))}
      />
    </DashboardLayout>
  );
}
