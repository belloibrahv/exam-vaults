import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import DashboardLayout from '@/components/DashboardLayout';
import LearningCatalog from '@/components/learning/LearningCatalog';
import { PageHeader } from '@/components/ui/misc';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Learn' };

export default async function DashboardLearningPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/auth/signin');
  }

  // Fetch all certifications with learning modules and user progress
  const certifications = await prisma.certification.findMany({
    where: {
      isActive: true,
    },
    include: {
      provider: true,
      level: true,
      learningModules: {
        include: {
          lessons: {
            include: {
              userProgress: {
                where: {
                  userId: session.user.id,
                },
              },
            },
          },
        },
      },
      userProgress: {
        where: {
          userId: session.user.id,
        },
      },
    },
    orderBy: [
      { provider: { order: 'asc' } },
      { level: { order: 'asc' } },
      { order: 'asc' },
    ],
  });

  return (
    <DashboardLayout user={session.user} currentPage="Learn">
      <PageHeader
        eyebrow="Learning center"
        title="Learn"
        description="Structured learning paths for every certification. Finish a path, answer its knowledge checks, and the practice exam unlocks."
      />
      <LearningCatalog certifications={certifications} />
    </DashboardLayout>
  );
}
