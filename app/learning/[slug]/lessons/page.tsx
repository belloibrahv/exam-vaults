import { redirect } from 'next/navigation';

export default function LegacyLessonsPage({ params }: { params: { slug: string } }) {
  redirect(`/dashboard/learning/${params.slug}/lessons`);
}
