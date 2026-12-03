import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { getLearnerOverview } from '@/lib/learner';
import DashboardLayout from '@/components/DashboardLayout';
import { PageHeader } from '@/components/ui/misc';
import ExamsCatalog from './ExamsCatalog';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Practice exams' };

export default async function ExamsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/auth/signin');
  const o = await getLearnerOverview(session.user.id);

  return (
    <DashboardLayout user={session.user} currentPage="Practice exams">
      <PageHeader
        eyebrow="Exam room"
        title="Practice exams"
        description="Timed, weighted toward harder questions, and graded on the server. Complete the learning path to unlock each exam."
      />
      <ExamsCatalog tracks={o.tracks} committedId={o.plan?.certificationId ?? null} />
    </DashboardLayout>
  );
}
