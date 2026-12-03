'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Zap } from 'lucide-react';

interface XPNotificationProps {
  xp: number;
  message: string;
  show: boolean;
  onHide: () => void;
}

/** Small, quiet XP toast. Announced politely to screen readers. */
export default function XPNotification({ xp, message, show, onHide }: XPNotificationProps) {
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(onHide, 3000);
    return () => clearTimeout(timer);
  }, [show, onHide]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 top-20 z-[100]">
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-overlay"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-fg">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink tabular">+{xp} XP</p>
              {message && <p className="text-xs text-ink-muted">{message}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function useXPNotification() {
  const [notification, setNotification] = useState({ xp: 0, message: '', show: false });

  const showNotification = useCallback((xp: number, message: string) => setNotification({ xp, message, show: true }), []);
  // Stable identity so the auto-hide timer is not reset on every render.
  const hideNotification = useCallback(() => setNotification((prev) => ({ ...prev, show: false })), []);

  return { notification, showNotification, hideNotification };
}
