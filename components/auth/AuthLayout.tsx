import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle2 } from 'lucide-react';
import ExamVaultsLogo from '@/components/ExamVaultsLogo';

const POINTS = [
  'A daily mindset reset and four missions that build the habit',
  'An honest readiness score, so you book the exam when you are ready',
  'Timed, server-graded practice exams with domain-level feedback',
  'Shareable results that keep you accountable to your network',
];

export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/30 blur-3xl" />
        <div className="relative">
          <Link href="/" className="inline-flex rounded-lg bg-white px-3 py-2">
            <ExamVaultsLogo size={30} variant="full" />
          </Link>
        </div>
        <div className="relative mt-auto max-w-md">
          <p className="t-overline text-white/50">Clean work · Clean mindset · Clean results</p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight text-white">
            Certification is a discipline. Train it daily.
          </h2>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map((p) => (
              <li key={p} className="flex gap-3 text-sm text-white/80">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-12 flex items-center gap-2 text-white/50">
          <span className="text-xs">Built by</span>
          <Image src="/images/logo.png" alt="Techvaults" width={80} height={20} className="h-4 w-auto brightness-0 invert opacity-70" />
        </div>
      </div>

      {/* Form */}
      <div className="flex flex-col px-6 py-10 sm:px-12">
        <div className="lg:hidden">
          <Link href="/">
            <ExamVaultsLogo size={30} variant="full" />
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
        <p className="text-center text-xs text-ink-muted">© {new Date().getFullYear()} ExamVaults by Techvaults</p>
      </div>
    </div>
  );
}
