'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowRight, Check, CircleDashed, Sparkles } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field, Textarea } from '@/components/ui/input';
import { refreshMe } from '@/components/shell/useMe';
import { cn } from '@/lib/utils';

export interface MissionView {
  key: 'check-in' | 'learn' | 'drill' | 'reflect';
  title: string;
  description: string;
  done: boolean;
  progress?: { current: number; target: number };
  href?: string;
  xp: number;
}

const SCALE = [
  { v: 1, label: 'Scattered' },
  { v: 2, label: 'Distracted' },
  { v: 3, label: 'Steady' },
  { v: 4, label: 'Focused' },
  { v: 5, label: 'Locked in' },
];

export default function MissionsCard({
  missions,
  completed,
  total,
  checkIn,
}: {
  missions: MissionView[];
  completed: number;
  total: number;
  checkIn: { intention: string; reflection: string | null } | null;
}) {
  const router = useRouter();
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [reflectOpen, setReflectOpen] = useState(false);
  const [mindset, setMindset] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [intention, setIntention] = useState('');
  const [reflection, setReflection] = useState('');
  const [busy, setBusy] = useState(false);

  const submitCheckIn = async () => {
    setBusy(true);
    const res = await fetch('/api/discipline/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mindset, energy, intention }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      toast.error(data?.details?.fieldErrors?.intention?.[0] ?? data.error ?? 'Could not save check-in');
      return;
    }
    setCheckInOpen(false);
    toast.success('Mindset reset complete', { description: data.xpAwarded ? `+${data.xpAwarded} XP. Now go execute.` : 'Updated.' });
    refreshMe();
    router.refresh();
  };

  const submitReflection = async () => {
    setBusy(true);
    const res = await fetch('/api/discipline/checkin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reflection }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      toast.error(data.error ?? 'Could not save reflection');
      return;
    }
    setReflectOpen(false);
    toast.success(data.xpAwarded ? `Clean day! +${data.xpAwarded} XP` : 'Loop closed', {
      description: data.xpAwarded ? 'Every mission complete. That is how it is done.' : 'Reflection saved.',
    });
    refreshMe();
    router.refresh();
  };

  const allDone = completed === total;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Today's missions"
        description={allDone ? 'Clean day. Standard met.' : 'Complete all four for a clean day bonus.'}
        action={<span className="text-sm font-semibold text-ink tabular">{completed}/{total}</span>}
      />
      <CardBody className="flex flex-1 flex-col">
        <Progress value={(completed / total) * 100} tone={allDone ? 'success' : 'brand'} size="sm" label="Missions complete" />
        {checkIn?.intention && (
          <div className="mt-4 rounded-lg border border-line bg-surface-muted/50 px-3 py-2.5">
            <p className="t-overline">Today&apos;s commitment</p>
            <p className="mt-0.5 text-sm text-ink">{checkIn.intention}</p>
          </div>
        )}
        <ul className="mt-4 flex-1 space-y-1">
          {missions.map((m) => {
            const action =
              m.done ? null : m.key === 'check-in' ? (
                <Button size="sm" onClick={() => setCheckInOpen(true)}>
                  Start
                </Button>
              ) : m.key === 'reflect' ? (
                <Button size="sm" variant="secondary" onClick={() => setReflectOpen(true)} disabled={!checkIn}>
                  Write
                </Button>
              ) : m.href ? (
                <Button asChild size="icon-sm" variant="ghost" aria-label={m.title}>
                  <Link href={m.href}>
                    <ArrowRight />
                  </Link>
                </Button>
              ) : null;
            return (
              <li key={m.key} className="flex items-center gap-3 rounded-lg px-2 py-2.5 -mx-2 hover:bg-surface-muted/50">
                <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', m.done ? 'bg-success text-white' : 'text-ink-muted')}>
                  {m.done ? <Check className="h-3.5 w-3.5" /> : <CircleDashed className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm font-medium', m.done ? 'text-ink-muted line-through decoration-ink-muted/40' : 'text-ink')}>{m.title}</p>
                  {!m.done && (
                    <p className="truncate text-xs text-ink-muted">
                      {m.progress && m.progress.target > 1 ? `${m.progress.current}/${m.progress.target} · ` : ''}
                      {m.description}
                    </p>
                  )}
                </div>
                {action}
              </li>
            );
          })}
        </ul>
        {allDone && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm font-medium text-success">
            <Sparkles className="h-4 w-4" /> Clean day secured. See you tomorrow.
          </div>
        )}
      </CardBody>

      {/* Mindset reset */}
      <Dialog open={checkInOpen} onOpenChange={setCheckInOpen}>
        <DialogContent title="Mindset reset" description="Sixty seconds to decide how you will show up today.">
          <div className="space-y-6 p-6">
            <Scale label="How focused are you right now?" value={mindset} onChange={setMindset} />
            <Scale label="Energy level" value={energy} onChange={setEnergy} />
            <Field label="Today I will…" hint="One concrete, finishable outcome. e.g. “Finish the IAM module and score 80%+ on its checks.”" htmlFor="intention">
              <Textarea id="intention" value={intention} onChange={(e) => setIntention(e.target.value)} maxLength={280} placeholder="Finish…" autoFocus />
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
            <Button variant="secondary" onClick={() => setCheckInOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitCheckIn} loading={busy} disabled={intention.trim().length < 3}>
              Commit
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reflection */}
      <Dialog open={reflectOpen} onOpenChange={setReflectOpen}>
        <DialogContent title="Close the loop" description={checkIn?.intention ? `This morning you committed to: “${checkIn.intention}”` : undefined}>
          <div className="p-6">
            <Field label="What did you learn, and what will you fix tomorrow?" htmlFor="reflection">
              <Textarea id="reflection" value={reflection} onChange={(e) => setReflection(e.target.value)} maxLength={1000} rows={5} autoFocus />
            </Field>
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
            <Button variant="secondary" onClick={() => setReflectOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitReflection} loading={busy} disabled={reflection.trim().length < 3}>
              Save reflection
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Scale({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink">{label}</legend>
      <div className="grid grid-cols-5 gap-2">
        {SCALE.map((s) => (
          <button
            key={s.v}
            type="button"
            onClick={() => onChange(s.v)}
            aria-pressed={value === s.v}
            className={cn(
              'flex flex-col items-center gap-1 rounded-lg border px-1 py-2.5 text-center transition-all',
              value === s.v ? 'border-brand bg-brand-soft/60 ring-1 ring-brand' : 'border-line hover:border-line-strong'
            )}
          >
            <span className="text-base font-semibold text-ink tabular">{s.v}</span>
            <span className="text-2xs text-ink-muted">{s.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
