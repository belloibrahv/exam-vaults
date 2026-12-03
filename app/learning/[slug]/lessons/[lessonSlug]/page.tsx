import { redirect } from 'next/navigation';

export default function LegacyLessonPage({ params }: { params: { slug: string; lessonSlug: string } }) {
  redirect(`/dashboard/learning/${params.slug}/lessons/${params.lessonSlug}`);
}
