'use client';

import type { ReactNode } from 'react';
import AppShell from '@/components/shell/AppShell';

interface DashboardLayoutProps {
  children: ReactNode;
  user: { name: string; email: string; role: string };
  currentPage?: string;
  /** Legacy flag: pages that manage their own container. */
  fullWidth?: boolean;
}

/** Backwards-compatible wrapper so every existing screen gets the new shell. */
export default function DashboardLayout({ children, user, currentPage, fullWidth = false }: DashboardLayoutProps) {
  return (
    <AppShell user={user} title={currentPage} bare={fullWidth}>
      {children}
    </AppShell>
  );
}
