'use client';

import * as React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { cn } from '@/lib/utils';

const tones = {
  brand: 'bg-brand',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  ink: 'bg-ink',
} as const;

export function Progress({
  value,
  tone = 'brand',
  size = 'md',
  className,
  label,
}: {
  value: number;
  tone?: keyof typeof tones;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <ProgressPrimitive.Root
      value={v}
      aria-label={label}
      className={cn(
        'relative w-full overflow-hidden rounded-full bg-surface-sunken',
        size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-3' : 'h-2',
        className
      )}
    >
      <ProgressPrimitive.Indicator
        className={cn('h-full rounded-full transition-[width] duration-700 ease-out', tones[tone])}
        style={{ width: `${v}%` }}
      />
    </ProgressPrimitive.Root>
  );
}

/** Circular progress used for readiness and score displays. */
export function ProgressRing({
  value,
  size = 120,
  stroke = 10,
  tone = 'brand',
  children,
  className,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  tone?: 'brand' | 'success' | 'warning' | 'danger' | 'ink';
  children?: React.ReactNode;
  className?: string;
  label?: string;
}) {
  const v = Math.max(0, Math.min(100, value || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const colors = {
    brand: 'rgb(var(--brand))',
    success: 'rgb(var(--success))',
    warning: 'rgb(var(--warning))',
    danger: 'rgb(var(--danger))',
    ink: 'rgb(var(--ink))',
  };
  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="meter"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--surface-sunken))" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
