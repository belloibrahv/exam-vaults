'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid3x3,
  Keyboard,
  Send,
} from 'lucide-react';
import ExamVaultsLogo from '@/components/ExamVaultsLogo';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, SheetContent } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/misc';
import { cn, formatTime } from '@/lib/utils';

export interface ClientQuestion {
  id: string;
  question: string;
  options: Array<{ id: string; text: string }>;
  selectCount: number;
  topic: string;
  difficulty: string;
}

interface ExamInterfaceProps {
  examAttemptId: string;
  questions: ClientQuestion[];
  certification: { name: string; code: string; providerSlug: string; passingScore: number };
  timeLimit: number; // seconds
  startedAt: string; // ISO
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

type Saved = { answers: Record<string, string[]>; flagged: string[]; index: number; times: Record<string, number> };

export default function ExamInterface({ examAttemptId, questions, certification, timeLimit, startedAt }: ExamInterfaceProps) {
  const router = useRouter();
  const storageKey = `ev:exam:${examAttemptId}`;
  const deadline = useMemo(() => new Date(startedAt).getTime() + timeLimit * 1000, [startedAt, timeLimit]);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.round((deadline - Date.now()) / 1000)));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const times = useRef<Record<string, number>>({});
  const enteredAt = useRef<number>(Date.now());
  const submittedRef = useRef(false);

  const q = questions[index];
  const selected = answers[q.id] ?? [];
  const isMulti = q.selectCount > 1;

  // ---- Restore saved progress (survives refresh) ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved: Saved = JSON.parse(raw);
        setAnswers(saved.answers ?? {});
        setFlagged(new Set(saved.flagged ?? []));
        setIndex(Math.min(saved.index ?? 0, questions.length - 1));
        times.current = saved.times ?? {};
        if (Object.keys(saved.answers ?? {}).length) toast.message('Progress restored', { description: 'Your answers were saved on this device.' });
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const data: Saved = { answers, flagged: Array.from(flagged), index, times: times.current };
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      /* storage full or disabled */
    }
  }, [answers, flagged, index, hydrated, storageKey]);

  // ---- Per-question time tracking ----
  const commitTime = useCallback(() => {
    const id = questions[index]?.id;
    if (!id) return;
    const now = Date.now();
    times.current[id] = (times.current[id] ?? 0) + Math.round((now - enteredAt.current) / 1000);
    enteredAt.current = now;
  }, [index, questions]);

  const goTo = useCallback(
    (i: number) => {
      if (i < 0 || i >= questions.length) return;
      commitTime();
      setIndex(i);
      setNavOpen(false);
    },
    [commitTime, questions.length]
  );

  // ---- Submit ----
  const submit = useCallback(
    async (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      commitTime();
      try {
        const res = await fetch('/api/exam/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            examAttemptId,
            timeSpent: Math.min(timeLimit, Math.round((Date.now() - new Date(startedAt).getTime()) / 1000)),
            answers: questions.map((qq) => ({
              questionId: qq.id,
              selectedAnswers: answers[qq.id] ?? [],
              flagged: flagged.has(qq.id),
              timeSpent: times.current[qq.id] ?? 0,
            })),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok && res.status !== 409) throw new Error(data.error || 'Submission failed');
        localStorage.removeItem(storageKey);
        if (auto) toast.message('Time is up', { description: 'Your exam was submitted automatically.' });
        router.replace(`/exam/results/${examAttemptId}`);
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        toast.error('Could not submit your exam', {
          description: err instanceof Error ? err.message : 'Check your connection and try again. Your answers are saved.',
        });
      }
    },
    [answers, commitTime, examAttemptId, flagged, questions, router, startedAt, storageKey, timeLimit]
  );

  // ---- Timer anchored to the server start time ----
  useEffect(() => {
    const t = setInterval(() => {
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        clearInterval(t);
        submit(true);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline, submit]);

  // ---- Leave guard ----
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (submittedRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const choose = useCallback(
    (optionId: string) => {
      setAnswers((prev) => {
        const cur = prev[q.id] ?? [];
        let next: string[];
        if (isMulti) {
          next = cur.includes(optionId) ? cur.filter((x) => x !== optionId) : [...cur, optionId];
        } else {
          next = [optionId];
        }
        const copy = { ...prev };
        if (next.length) copy[q.id] = next;
        else delete copy[q.id];
        return copy;
      });
    },
    [isMulti, q.id]
  );

  const toggleFlag = useCallback(() => {
    setFlagged((prev) => {
      const n = new Set(prev);
      if (n.has(q.id)) n.delete(q.id);
      else n.add(q.id);
      return n;
    });
  }, [q.id]);

  // ---- Keyboard shortcuts ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen || navOpen || shortcutsOpen) return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const num = Number(k);
      if (num >= 1 && num <= q.options.length) {
        choose(q.options[num - 1].id);
      } else if (k.length === 1 && LETTERS.slice(0, q.options.length).map((l) => l.toLowerCase()).includes(k) && k !== 'f') {
        choose(q.options[LETTERS.findIndex((l) => l.toLowerCase() === k)].id);
      } else if (k === 'arrowright' || k === 'n') {
        goTo(index + 1);
      } else if (k === 'arrowleft' || k === 'p') {
        goTo(index - 1);
      } else if (k === 'f') {
        toggleFlag();
      } else if (k === '?') {
        setShortcutsOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choose, confirmOpen, goTo, index, navOpen, q.options, shortcutsOpen, toggleFlag]);

  const answeredCount = questions.filter((qq) => (answers[qq.id] ?? []).length > 0).length;
  const unanswered = questions.length - answeredCount;
  const progressPct = (answeredCount / questions.length) * 100;
  const lowTime = remaining <= Math.min(300, timeLimit * 0.1);

  const navigator = (
    <QuestionNavigator
      questions={questions}
      answers={answers}
      flagged={flagged}
      current={index}
      onSelect={goTo}
      answeredCount={answeredCount}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <ExamVaultsLogo size={28} variant="icon" className="shrink-0" />
          <div className="hidden h-6 w-px bg-line sm:block" />
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <CloudProviderLogo provider={certification.providerSlug} size={20} className="hidden shrink-0 sm:block" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{certification.name}</p>
              <p className="truncate text-xs text-ink-muted">
                {certification.code} · Practice exam · Pass mark {certification.passingScore}%
              </p>
            </div>
          </div>
          <div
            className={cn(
              'flex items-center gap-2 rounded-full border px-3 py-1.5 tabular text-sm font-semibold transition-colors',
              lowTime ? 'border-danger/30 bg-danger-soft text-danger' : 'border-line bg-surface text-ink'
            )}
            role="timer"
            aria-live={lowTime ? 'polite' : 'off'}
            aria-label={`Time remaining ${formatTime(remaining)}`}
          >
            <Clock className="h-4 w-4" />
            {formatTime(remaining)}
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden md:inline-flex"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
          >
            <Keyboard />
          </Button>
          <Button onClick={() => setConfirmOpen(true)} disabled={submitting} size="md">
            <Send />
            <span className="hidden sm:inline">Submit</span>
          </Button>
        </div>
        <Progress value={progressPct} size="sm" className="rounded-none" label="Exam progress" />
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 pb-28 sm:px-6 lg:pb-8">
        {/* Question */}
        <main className="min-w-0 flex-1">
          <article className="rounded-2xl border border-line bg-surface shadow-card" aria-labelledby="question-text">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink tabular">
                  Question {index + 1}
                  <span className="font-normal text-ink-muted"> of {questions.length}</span>
                </span>
                <Badge tone="neutral" size="sm">
                  {q.topic}
                </Badge>
                {isMulti && (
                  <Badge tone="info" size="sm">
                    Select {q.selectCount}
                  </Badge>
                )}
              </div>
              <Button
                variant={flagged.has(q.id) ? 'subtle' : 'ghost'}
                size="sm"
                onClick={toggleFlag}
                aria-pressed={flagged.has(q.id)}
                className={cn(flagged.has(q.id) && 'text-warning')}
              >
                <Flag fill={flagged.has(q.id) ? 'currentColor' : 'none'} />
                {flagged.has(q.id) ? 'Flagged' : 'Flag for review'}
              </Button>
            </div>

            <div className="px-5 py-6 sm:px-8 sm:py-8">
              <h2 id="question-text" className="whitespace-pre-line text-[17px] font-medium leading-8 text-ink sm:text-lg">
                {q.question}
              </h2>
              <p className="mt-2 text-sm text-ink-muted">
                {isMulti ? `Choose ${q.selectCount} answers.` : 'Choose the best answer.'}
              </p>

              <div className="mt-6 space-y-3" role={isMulti ? 'group' : 'radiogroup'} aria-labelledby="question-text">
                {q.options.map((opt, i) => {
                  const isSel = selected.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role={isMulti ? 'checkbox' : 'radio'}
                      aria-checked={isSel}
                      onClick={() => choose(opt.id)}
                      className={cn(
                        'group flex w-full items-start gap-4 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:shadow-focus',
                        isSel
                          ? 'border-brand bg-brand-soft/60 ring-1 ring-brand'
                          : 'border-line bg-surface hover:border-line-strong hover:bg-surface-muted/60'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center text-xs font-semibold transition-colors',
                          isMulti ? 'rounded-md' : 'rounded-full',
                          isSel ? 'bg-brand text-white' : 'border border-line-strong bg-surface text-ink-secondary group-hover:border-ink-muted'
                        )}
                      >
                        {isSel ? <Check className="h-4 w-4" /> : LETTERS[i]}
                      </span>
                      <span className="pt-0.5 text-[15px] leading-6 text-ink">{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden items-center justify-between border-t border-line px-5 py-4 sm:px-8 lg:flex">
              <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
                <ChevronLeft /> Previous
              </Button>
              <span className="text-xs text-ink-muted">
                Press <Kbd>1</Kbd>–<Kbd>{q.options.length}</Kbd> to answer, <Kbd>F</Kbd> to flag, <Kbd>←</Kbd>
                <Kbd>→</Kbd> to move
              </span>
              {index === questions.length - 1 ? (
                <Button onClick={() => setConfirmOpen(true)}>
                  Review & submit <Send />
                </Button>
              ) : (
                <Button variant="dark" onClick={() => goTo(index + 1)}>
                  Next <ChevronRight />
                </Button>
              )}
            </div>
          </article>

          <p className="mt-4 text-center text-xs text-ink-muted">
            Read every word. Eliminate what is wrong, then decide. Flag and move on. Don&apos;t let one question cost you five.
          </p>
        </main>

        {/* Navigator (desktop) */}
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="sticky top-24 rounded-2xl border border-line bg-surface p-5 shadow-card">{navigator}</div>
        </aside>
      </div>

      {/* Mobile bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous question">
            <ChevronLeft />
          </Button>
          <Button variant="subtle" className="flex-1" onClick={() => setNavOpen(true)}>
            <Grid3x3 />
            <span className="tabular">
              {index + 1} / {questions.length}
            </span>
            {flagged.size > 0 && (
              <Badge tone="warning" size="sm">
                {flagged.size} flagged
              </Badge>
            )}
          </Button>
          {index === questions.length - 1 ? (
            <Button size="icon" onClick={() => setConfirmOpen(true)} aria-label="Review and submit">
              <Send />
            </Button>
          ) : (
            <Button variant="dark" size="icon" onClick={() => goTo(index + 1)} aria-label="Next question">
              <ChevronRight />
            </Button>
          )}
        </div>
      </div>

      {/* Mobile navigator sheet */}
      <Dialog open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent title="Question navigator" className="max-w-sm p-5">
          {navigator}
        </SheetContent>
      </Dialog>

      {/* Submit confirmation */}
      <Dialog open={confirmOpen} onOpenChange={(o) => !submitting && setConfirmOpen(o)}>
        <DialogContent title="Submit your exam?" description="Once submitted, answers are final and your attempt is graded.">
          <div className="space-y-4 p-6">
            <div className="grid grid-cols-3 gap-3 text-center">
              <SummaryCell label="Answered" value={answeredCount} tone="text-success" />
              <SummaryCell label="Unanswered" value={unanswered} tone={unanswered ? 'text-danger' : 'text-ink'} />
              <SummaryCell label="Flagged" value={flagged.size} tone={flagged.size ? 'text-warning' : 'text-ink'} />
            </div>
            {unanswered > 0 && (
              <div className="flex gap-3 rounded-lg border border-warning/25 bg-warning-soft p-3 text-sm text-warning">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {unanswered} question{unanswered === 1 ? ' is' : 's are'} unanswered and will be marked incorrect.
                </span>
              </div>
            )}
            <p className="text-sm text-ink-muted">
              Time remaining: <span className="font-medium text-ink tabular">{formatTime(remaining)}</span>. Own the result,
              whatever it is.
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-line px-6 py-4 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Keep working
            </Button>
            <Button onClick={() => submit(false)} loading={submitting}>
              Submit exam
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Shortcuts */}
      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent title="Keyboard shortcuts" size="sm">
          <dl className="divide-y divide-line px-6 py-2 text-sm">
            {[
              ['Select answer', '1 – 6 or A – E'],
              ['Next question', '→ or N'],
              ['Previous question', '← or P'],
              ['Flag for review', 'F'],
              ['Show shortcuts', '?'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-3">
                <dt className="text-ink-secondary">{k}</dt>
                <dd className="font-mono text-xs text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryCell({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface-muted/50 px-3 py-3">
      <div className={cn('text-2xl font-semibold tabular', tone)}>{value}</div>
      <div className="mt-0.5 text-xs text-ink-muted">{label}</div>
    </div>
  );
}

function QuestionNavigator({
  questions,
  answers,
  flagged,
  current,
  onSelect,
  answeredCount,
}: {
  questions: ClientQuestion[];
  answers: Record<string, string[]>;
  flagged: Set<string>;
  current: number;
  onSelect: (i: number) => void;
  answeredCount: number;
}) {
  const [filter, setFilter] = useState<'all' | 'unanswered' | 'flagged'>('all');
  const visible = questions
    .map((qq, i) => ({ qq, i }))
    .filter(({ qq }) =>
      filter === 'all' ? true : filter === 'flagged' ? flagged.has(qq.id) : !(answers[qq.id] ?? []).length
    );

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">Questions</h3>
        <span className="text-xs text-ink-muted tabular">
          {answeredCount}/{questions.length} answered
        </span>
      </div>
      <div className="mt-3 flex gap-1 rounded-lg bg-surface-muted p-1 text-xs">
        {(['all', 'unanswered', 'flagged'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'flex-1 rounded-md px-2 py-1.5 font-medium capitalize transition-colors',
              filter === f ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            )}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="mt-4 grid max-h-[50vh] grid-cols-6 gap-1.5 overflow-y-auto scrollbar-thin pr-1 lg:max-h-[420px]">
        {visible.map(({ qq, i }) => {
          const done = (answers[qq.id] ?? []).length > 0;
          const isFlag = flagged.has(qq.id);
          return (
            <button
              key={qq.id}
              onClick={() => onSelect(i)}
              aria-label={`Question ${i + 1}${done ? ', answered' : ''}${isFlag ? ', flagged' : ''}`}
              aria-current={i === current ? 'step' : undefined}
              className={cn(
                'relative flex aspect-square items-center justify-center rounded-md text-xs font-medium tabular transition-all',
                i === current
                  ? 'bg-ink text-white'
                  : done
                    ? 'bg-brand-soft text-brand hover:bg-brand-soft/70'
                    : 'border border-line bg-surface text-ink-secondary hover:border-line-strong'
              )}
            >
              {i + 1}
              {isFlag && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-warning ring-2 ring-surface" />}
            </button>
          );
        })}
        {visible.length === 0 && <p className="col-span-6 py-6 text-center text-xs text-ink-muted">Nothing here.</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-xs text-ink-muted">
        <Legend className="bg-brand-soft" label="Answered" />
        <Legend className="border border-line bg-surface" label="Unanswered" />
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-warning" /> Flagged
        </span>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-3 w-3 rounded', className)} /> {label}
    </span>
  );
}
