import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import CloudFoundationsClient from '@/components/learning/CloudFoundationsClient';
import { authOptions } from '@/lib/auth';

export default async function CloudFoundationsPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/auth/signin');
  }

  return (
    <DashboardLayout user={session.user} currentPage="Learn · Cloud Foundations">
      <CloudFoundationsClient />
    </DashboardLayout>
  );
}
