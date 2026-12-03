import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface DashboardLessonsPageProps {
  params: {
    slug: string;
  };
}

export default async function DashboardLessonsPage({ params }: DashboardLessonsPageProps) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/auth/signin');
  }

  const certification = await prisma.certification.findUnique({
    where: {
      slug: params.slug,
    },
    include: {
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
    },
  });

  if (!certification || certification.learningModules.length === 0) {
    notFound();
  }

  // First uncompleted lesson anywhere in the path, else the very first lesson.
  const ordered = certification.learningModules.flatMap((m) => m.lessons);
  const firstLessonSlug = (ordered.find((l) => !l.userProgress[0]?.completed) ?? ordered[0])?.slug;

  if (!firstLessonSlug) {
    notFound();
  }

  redirect(`/dashboard/learning/${params.slug}/lessons/${firstLessonSlug}`);
}