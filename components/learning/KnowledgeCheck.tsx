'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, HelpCircle, Lightbulb, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/misc';
import { refreshMe } from '@/components/shell/useMe';
import { cn } from '@/lib/utils';

interface CheckData {
  id: string;
  question: string;
  options: Array<{ id: string; text: string }>;
  /** Only present once the learner has attempted the check. */
  correctAnswer: string | null;
  explanation: string | null;
  userAnswers: Array<{ selectedAnswer: string; isCorrect: boolean }>;
}

interface Result {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string | null;
  xpAwarded: number;
}

export default function KnowledgeCheck({
  lessonId,
  onXP,
  onStatusChange,
}: {
  lessonId: string;
  onXP?: (xp: number, message: string) => void;
  /** Reports how many checks are answered correctly, so the lesson can gate completion. */
  onStatusChange?: (status: { total: number; correct: number; answered: number }) => void;
}) {
  const [checks, setChecks] = useState<CheckData[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  /** Show the stored answer for a check, or reset for a fresh attempt. */
  const hydrate = useCallback((check: CheckData | undefined) => {
    const prior = check?.userAnswers[0];
    if (check && prior && check.correctAnswer) {
      setSelected(prior.selectedAnswer);
      setResult({ isCorrect: prior.isCorrect, correctAnswer: check.correctAnswer, explanation: check.explanation, xpAwarded: 0 });
    } else {
      setSelected('');
      setResult(null);
    }
    setError('');
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setIndex(0);
    fetch(`/api/learning/knowledge-checks?lessonId=${lessonId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: CheckData[]) => {
        if (cancelled) return;
        setChecks(data);
        hydrate(data[0]);
      })
      .catch(() => !cancelled && setChecks([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [lessonId, hydrate]);

  useEffect(() => {
    onStatusChange?.({
      total: checks.length,
      answered: checks.filter((c) => c.userAnswers.length > 0).length,
      correct: checks.filter((c) => c.userAnswers[0]?.isCorrect).length,
    });
  }, [checks, onStatusChange]);

  const go = (next: number) => {
    setIndex(next);
    hydrate(checks[next]);
  };

  const submit = async () => {
    const check = checks[index];
    if (!check || !selected) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/learning/knowledge-checks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ knowledgeCheckId: check.id, selectedAnswer: selected }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setResult({ isCorrect: data.isCorrect, correctAnswer: data.correctAnswer, explanation: data.explanation, xpAwarded: data.xpAwarded });
      if (data.xpAwarded > 0) onXP?.(data.xpAwarded, 'Correct on the first try');
      refreshMe();
      setChecks((prev) =>
        prev.map((c) => {
          if (c.id !== check.id) return c;
          const alreadyCorrect = c.userAnswers[0]?.isCorrect;
          return {
            ...c,
            correctAnswer: data.correctAnswer,
            explanation: data.explanation,
            userAnswers: alreadyCorrect ? c.userAnswers : [{ selectedAnswer: selected, isCorrect: data.isCorrect }],
          };
        })
      );
    } catch {
      setError('Could not submit your answer. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-4 h-4 w-3/4" />
        <div className="mt-5 space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (!checks.length) return null;

  const check = checks[index];
  const answered = checks.filter((c) => c.userAnswers.length > 0).length;
  const correct = checks.filter((c) => c.userAnswers[0]?.isCorrect).length;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-info-soft text-info">
            <HelpCircle className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h3 className="t-heading">Knowledge check</h3>
            <p className="text-xs text-ink-muted tabular">
              Question {index + 1} of {checks.length} · {correct}/{checks.length} correct
            </p>
          </div>
        </div>
        <div className="flex w-full items-center gap-3 sm:w-48">
          <Progress value={(answered / checks.length) * 100} size="sm" tone="info" label="Checks answered" />
        </div>
      </div>

      <div className="px-5 py-5 sm:px-6">
        <p className="text-[15px] font-medium leading-6 text-ink">{check.question}</p>

        <div className="mt-4 space-y-2" role="radiogroup" aria-label="Answer options">
          {check.options.map((option, i) => {
            const isSelected = selected === option.id;
            const isRight = !!result && option.id === result.correctAnswer;
            const isWrong = !!result && isSelected && !result.isCorrect;
            return (
              <button
                key={option.id}
                role="radio"
                aria-checked={isSelected}
                disabled={!!result}
                onClick={() => setSelected(option.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                  result
                    ? isRight
                      ? 'border-success bg-success-soft text-ink'
                      : isWrong
                        ? 'border-danger bg-danger-soft text-ink'
                        : 'border-line text-ink-muted'
                    : isSelected
                      ? 'border-brand bg-brand-soft/60 text-ink shadow-focus'
                      : 'border-line-strong text-ink-secondary hover:border-ink-muted hover:bg-surface-muted'
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-2xs font-semibold',
                    isSelected && !result ? 'border-brand bg-brand text-brand-fg' : 'border-line-strong text-ink-muted'
                  )}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="flex-1">{option.text}</span>
                {isRight && <CheckCircle2 className="h-4 w-4 text-success" />}
                {isWrong && <XCircle className="h-4 w-4 text-danger" />}
              </button>
            );
          })}
        </div>

        {result && (
          <div
            className={cn(
              'mt-4 rounded-lg border px-4 py-3 animate-fade-in',
              result.isCorrect ? 'border-success/30 bg-success-soft' : 'border-danger/30 bg-danger-soft'
            )}
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              {result.isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-success" /> <span className="text-success">Correct</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-danger" /> <span className="text-danger">Not quite</span>
                </>
              )}
              {result.xpAwarded > 0 && (
                <Badge tone="brand" size="sm" className="ml-auto">
                  +{result.xpAwarded} XP
                </Badge>
              )}
            </div>
            {result.explanation && (
              <p className="mt-2 flex gap-2 text-sm leading-6 text-ink-secondary">
                <Lightbulb className="mt-1 h-3.5 w-3.5 shrink-0 text-warning" />
                {result.explanation}
              </p>
            )}
          </div>
        )}

        {error && <p className="mt-3 text-sm text-danger">{error}</p>}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {!result ? (
            <Button onClick={submit} disabled={!selected} loading={submitting}>
              Check answer
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => hydrate(undefined)}>
              <RotateCcw /> Practice again
            </Button>
          )}
          {checks.length > 1 && (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => go(index - 1)} disabled={index === 0}>
                <ChevronLeft /> Previous
              </Button>
              <Button variant="secondary" size="sm" onClick={() => go(index + 1)} disabled={index === checks.length - 1}>
                Next <ChevronRight />
              </Button>
            </div>
          )}
        </div>
        {result && !result.isCorrect && (
          <p className="mt-3 text-xs text-ink-muted">XP is only awarded for a correct first attempt. Retries are for practice.</p>
        )}
      </div>
    </Card>
  );
}
