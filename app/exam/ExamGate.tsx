import Link from 'next/link';
import { BookOpen, Clock, FileQuestion, Lock, RotateCcw } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import Countdown from './Countdown';

type Props = {
  user: { name: string; email: string; role: string };
  certification: { name: string; code: string; slug: string; provider: { slug: string } };
} & (
  | { reason: 'locked'; lessonsDone: number; lessonsTotal: number }
  | { reason: 'cooldown'; retakeAt: string; lastAttemptId: string; lastScore: number }
  | { reason: 'empty' }
);

/** Explains why an exam can't start yet, and gives the learner the next disciplined action. */
export default function ExamGate(props: Props) {
  const { certification } = props;

  let icon = <Lock className="h-6 w-6" />;
  let title = '';
  let body: React.ReactNode = null;
  let actions: React.ReactNode = null;

  if (props.reason === 'locked') {
    const pct = Math.round((props.lessonsDone / props.lessonsTotal) * 100);
    title = 'Finish the learning path first';
    body = (
      <>
        <p>
          Full practice exams unlock once every lesson is complete. Mastery comes before testing, so the score you earn
          reflects what you know.
        </p>
        <div className="mt-6 text-left">
          <div className="mb-2 flex justify-between text-xs text-ink-muted tabular">
            <span>Learning path</span>
            <span>
              {props.lessonsDone}/{props.lessonsTotal} lessons · {pct}%
            </span>
          </div>
          <Progress value={pct} />
        </div>
      </>
    );
    actions = (
      <Button asChild size="lg">
        <Link href={`/dashboard/learning/${certification.slug}`}>
          <BookOpen /> Continue learning
        </Link>
      </Button>
    );
  } else if (props.reason === 'cooldown') {
    icon = <Clock className="h-6 w-6" />;
    title = 'Review before you retry';
    body = (
      <>
        <p>
          You scored <strong className="text-ink">{props.lastScore}%</strong> on your last attempt. Use the cooldown to
          study every question you missed. Retrying without reviewing just repeats the same mistakes.
        </p>
        <div className="mt-6 rounded-xl border border-line bg-surface-muted/50 p-4">
          <p className="t-overline">Next attempt available in</p>
          <Countdown to={props.retakeAt} className="mt-1 text-2xl font-semibold text-ink tabular" />
        </div>
      </>
    );
    actions = (
      <>
        <Button asChild size="lg">
          <Link href={`/exam/results/${props.lastAttemptId}?filter=incorrect`}>
            <RotateCcw /> Review missed questions
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href={`/dashboard/learning/${certification.slug}`}>Study the material</Link>
        </Button>
      </>
    );
  } else {
    icon = <FileQuestion className="h-6 w-6" />;
    title = 'Question bank in preparation';
    body = <p>Practice questions for this certification are being written and reviewed. Start with the learning path in the meantime.</p>;
    actions = (
      <Button asChild size="lg" variant="secondary">
        <Link href="/dashboard/exams">Browse other exams</Link>
      </Button>
    );
  }

  return (
    <DashboardLayout user={props.user} currentPage="Practice exams">
      <div className="mx-auto max-w-xl py-8">
        <Card className="p-8 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-ink-secondary">{icon}</div>
          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-ink-muted">
            <CloudProviderLogo provider={certification.provider.slug} size={16} />
            {certification.name} · {certification.code}
          </div>
          <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
          <div className="mt-3 text-sm leading-6 text-ink-secondary">{body}</div>
          <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">{actions}</div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
