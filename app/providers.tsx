'use client';

import { SessionProvider } from 'next-auth/react';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <TooltipProvider delayDuration={200}>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast: 'rounded-lg border border-line bg-surface text-ink shadow-raised font-sans',
              description: 'text-ink-muted',
            },
          }}
        />
      </TooltipProvider>
    </SessionProvider>
  );
}
