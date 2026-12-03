import { redirect } from 'next/navigation';

export default function LegacyCertificationPage({ params }: { params: { slug: string } }) {
  redirect(`/dashboard/learning/${params.slug}`);
}
