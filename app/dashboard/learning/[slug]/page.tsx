import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import DashboardLayout from '@/components/DashboardLayout';
import CertificationOverview from '@/components/learning/CertificationOverview';

interface DashboardCertificationPageProps {
  params: {
    slug: string;
  };
  searchParams: { tab?: string };
}

export default async function DashboardCertificationPage({ params, searchParams }: DashboardCertificationPageProps) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/auth/signin');
  }

  const certification = await prisma.certification.findUnique({
    where: {
      slug: params.slug,
    },
    include: {
      provider: true,
      level: true,
      domains: {
        orderBy: { order: 'asc' },
      },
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
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { order: 'asc' },
      },
      userProgress: {
        where: {
          userId: session.user.id,
        },
      },
      examAttempts: {
        where: {
          userId: session.user.id,
          completedAt: { not: null },
        },
        orderBy: { completedAt: 'desc' },
        take: 5,
      },
    },
  });

  if (!certification) {
    notFound();
  }

  return (
    <DashboardLayout user={session.user} currentPage={`Learn · ${certification.name}`}>
      <CertificationOverview certification={certification} initialTab={searchParams.tab} />
    </DashboardLayout>
  );
}