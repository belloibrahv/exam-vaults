'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, Lock, Mail, User } from 'lucide-react';
import AuthLayout from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const s = strength(form.password);
  const mismatch = form.confirm.length > 0 && form.confirm !== form.password;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (form.password.length < 8) return setError('Use at least 8 characters for your password.');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name.trim(), email: form.email.trim(), password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create your account.');
        return;
      }
      // Sign straight in and go to onboarding: commitment first.
      const login = await signIn('credentials', { email: form.email.trim(), password: form.password, redirect: false });
      if (login?.error) router.push('/auth/signin?registered=true');
      else {
        router.push('/dashboard/commitment');
        router.refresh();
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AuthLayout title="Create your account" subtitle="Two minutes to set up. A lifetime habit to build.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger-soft p-3 text-sm text-danger animate-shake">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </div>
        )}
        <Field label="Full name" htmlFor="name" hint="Shown on shared results and the leaderboard.">
          <Input id="name" autoComplete="name" required leadingIcon={<User />} value={form.name} onChange={set('name')} placeholder="Ada Okafor" />
        </Field>
        <Field label="Work email" htmlFor="email">
          <Input id="email" type="email" autoComplete="email" required leadingIcon={<Mail />} value={form.email} onChange={set('email')} placeholder="you@company.com" />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" type="password" autoComplete="new-password" required leadingIcon={<Lock />} value={form.password} onChange={set('password')} />
          {form.password && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={cn('h-1 flex-1 rounded-full', i < s ? (s >= 3 ? 'bg-success' : s === 2 ? 'bg-warning' : 'bg-danger') : 'bg-surface-sunken')} />
                ))}
              </div>
              <span className="text-2xs text-ink-muted">{['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][s]}</span>
            </div>
          )}
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={mismatch ? 'Passwords do not match' : undefined}>
          <Input id="confirm" type="password" autoComplete="new-password" required leadingIcon={<Lock />} value={form.confirm} onChange={set('confirm')} aria-invalid={mismatch} />
        </Field>
        <Button type="submit" size="lg" block loading={loading} disabled={!form.name || !form.email || !form.password || mismatch}>
          Create account
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link href="/auth/signin" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
