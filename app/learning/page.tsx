import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

/** Legacy route: the learning center lives inside the dashboard shell. */
export default function LegacyLearningPage() {
  redirect('/dashboard/learning');
}
