'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { BadgeCheck, CalendarDays, Check, Clock, PenLine, ShieldCheck, Target } from 'lucide-react';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/misc';
import { DISCIPLINE_CODE } from '@/lib/ranks';
import { cn } from '@/lib/utils';

interface Cert {
  id: string;
  name: string;
  code: string;
  provider: { name: string; slug: string };
  level: { name: string; order: number };
}

interface PlanState {
  certificationId: string | null;
  targetDate: string;
  dailyMinutes: number;
  studyDays: number[];
  motivation: string;
  pledgedAt: string | null;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MINUTES = [15, 30, 45, 60, 90, 120];

export default function CommitmentClient({
  certifications,
  plan,
  checkIns,
}: {
  certifications: Cert[];
  plan: PlanState | null;
  checkIns: { date: string; mindset: number; energy: number; intention: string; reflection: string | null }[];
}) {
  const router = useRouter();
  const [state, setState] = useState<PlanState>(
    plan ?? { certificationId: null, targetDate: '', dailyMinutes: 45, studyDays: [1, 2, 3, 4, 5], motivation: '', pledgedAt: null }
  );
  const [accepted, setAccepted] = useState<Set<number>>(new Set(plan?.pledgedAt ? DISCIPLINE_CODE.map((_, i) => i) : []));
  const [saving, setSaving] = useState(false);

  const grouped = useMemo(() => {
    const g: Record<string, Cert[]> = {};
    certifications.forEach((c) => (g[c.provider.name] ??= []).push(c));
    return g;
  }, [certifications]);

  const weeklyHours = Math.round(((state.dailyMinutes * state.studyDays.length) / 60) * 10) / 10;
  const daysLeft = state.targetDate ? Math.ceil((new Date(state.targetDate).getTime() - Date.now()) / 86_400_000) : null;
  const totalHours = daysLeft && daysLeft > 0 ? Math.round((weeklyHours * daysLeft) / 7) : null;
  const pledged = !!state.pledgedAt;
  const allAccepted = accepted.size === DISCIPLINE_CODE.length;
  const minDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const save = async (pledge: boolean) => {
    setSaving(true);
    const res = await fetch('/api/discipline/plan', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        certificationId: state.certificationId || null,
        targetDate: state.targetDate || null,
        dailyMinutes: state.dailyMinutes,
        studyDays: state.studyDays,
        motivation: state.motivation || null,
        pledge,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      const fe = data?.details?.fieldErrors;
      toast.error(data.error ?? 'Could not save', { description: fe ? Object.values(fe).flat().join(' ') : undefined });
      return;
    }
    setState((s) => ({ ...s, pledgedAt: data.plan.pledgedAt }));
    toast.success(pledge && !pledged ? 'Commitment signed' : 'Plan saved', {
      description: pledge && !pledged ? 'Your word is now on record. Hold yourself to it.' : undefined,
    });
    router.refresh();
  };

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
      <div className="space-y-6 xl:col-span-2">
        {/* Plan */}
        <Card>
          <CardHeader icon={<Target />} title="Target & cadence" description="Specific goals with dates get done. Vague ones don't." />
          <CardBody className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Target certification" htmlFor="cert">
                <Select
                  id="cert"
                  value={state.certificationId ?? ''}
                  onChange={(e) => setState((s) => ({ ...s, certificationId: e.target.value || null }))}
                >
                  <option value="">Select a certification…</option>
                  {Object.entries(grouped).map(([provider, certs]) => (
                    <optgroup key={provider} label={provider}>
                      {certs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
              <Field label="Target exam date" htmlFor="date" hint={daysLeft && daysLeft > 0 ? `${daysLeft} days from today` : 'When will you sit the real exam?'}>
                <Input id="date" type="date" min={minDate} value={state.targetDate} onChange={(e) => setState((s) => ({ ...s, targetDate: e.target.value }))} />
              </Field>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Daily study time</p>
              <div className="flex flex-wrap gap-2">
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setState((s) => ({ ...s, dailyMinutes: m }))}
                    aria-pressed={state.dailyMinutes === m}
                    className={cn(
                      'h-9 rounded-md border px-3.5 text-sm font-medium transition-colors',
                      state.dailyMinutes === m ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-secondary hover:bg-surface-muted'
                    )}
                  >
                    {m < 60 ? `${m} min` : `${m / 60} hr${m > 60 ? 's' : ''}`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Study days</p>
              <div className="grid grid-cols-7 gap-2">
                {DAYS.map((d, i) => {
                  const on = state.studyDays.includes(i);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setState((s) => ({ ...s, studyDays: on ? s.studyDays.filter((x) => x !== i) : [...s.studyDays, i].sort() }))
                      }
                      className={cn(
                        'h-10 rounded-md border text-sm font-medium transition-colors',
                        on ? 'border-brand bg-brand-soft text-brand' : 'border-line-strong text-ink-muted hover:bg-surface-muted'
                      )}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            <Field label="Why does this matter to you?" htmlFor="why" hint="You'll see this on hard days. Make it honest.">
              <Textarea
                id="why"
                value={state.motivation}
                maxLength={500}
                onChange={(e) => setState((s) => ({ ...s, motivation: e.target.value }))}
                placeholder="e.g. To lead our cloud migration project with confidence, and to prove to myself I finish what I start."
              />
            </Field>
          </CardBody>
          <CardFooter className="justify-between">
            <p className="text-sm text-ink-muted">
              <span className="font-semibold text-ink tabular">{weeklyHours} hrs</span> per week
              {totalHours ? (
                <>
                  {' '}· <span className="font-semibold text-ink tabular">{totalHours} hrs</span> before exam day
                </>
              ) : null}
            </p>
            <Button variant="secondary" onClick={() => save(false)} loading={saving && pledged}>
              Save plan
            </Button>
          </CardFooter>
        </Card>

        {/* Pledge */}
        <Card className={cn(pledged && 'border-success/30')}>
          <CardHeader
            icon={<ShieldCheck />}
            title="The ExamVaults discipline code"
            description={pledged ? `Signed ${new Date(state.pledgedAt!).toLocaleDateString('en', { dateStyle: 'long' })}` : 'Read each principle. Accept it only if you mean it.'}
            action={pledged ? <Badge tone="success"><BadgeCheck /> Signed</Badge> : null}
          />
          <CardBody>
            <ol className="space-y-2">
              {DISCIPLINE_CODE.map((p, i) => {
                const on = accepted.has(i);
                return (
                  <li key={p.title}>
                    <button
                      type="button"
                      disabled={pledged}
                      onClick={() =>
                        setAccepted((prev) => {
                          const n = new Set(prev);
                          if (n.has(i)) n.delete(i);
                          else n.add(i);
                          return n;
                        })
                      }
                      className={cn(
                        'flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-all',
                        on ? 'border-ink/20 bg-surface-muted/60' : 'border-line hover:border-line-strong',
                        pledged && 'cursor-default'
                      )}
                    >
                      <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors', on ? 'border-ink bg-ink text-white' : 'border-line-strong')}>
                        {on && <Check className="h-4 w-4" />}
                      </span>
                      <span>
                        <span className="text-sm font-semibold text-ink">
                          {i + 1}. {p.title}
                        </span>
                        <span className="mt-0.5 block text-sm text-ink-secondary">{p.body}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </CardBody>
          {!pledged && (
            <CardFooter className="justify-between">
              <p className="text-sm text-ink-muted tabular">
                {accepted.size}/{DISCIPLINE_CODE.length} accepted
              </p>
              <Button onClick={() => save(true)} disabled={!allAccepted || !state.certificationId} loading={saving}>
                <PenLine /> Sign my commitment
              </Button>
            </CardFooter>
          )}
        </Card>
      </div>

      {/* Check-in journal */}
      <Card className="h-fit">
        <CardHeader icon={<CalendarDays />} title="Mindset journal" description="Your last 30 days of check-ins" />
        <CardBody className="max-h-[720px] overflow-y-auto scrollbar-thin">
          {checkIns.length ? (
            <ol className="relative space-y-5 border-l border-line pl-5">
              {checkIns.map((c) => (
                <li key={c.date} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-brand" />
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span className="font-medium text-ink">
                      {new Date(c.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-2 tabular">
                      <span title="Focus">F {c.mindset}/5</span>
                      <span title="Energy">E {c.energy}/5</span>
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink">{c.intention}</p>
                  {c.reflection && <p className="mt-1.5 border-l-2 border-line pl-3 text-sm italic text-ink-muted">{c.reflection}</p>}
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState icon={<Clock />} title="No check-ins yet" description="Do your first mindset reset from the Overview page." className="py-8" />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
