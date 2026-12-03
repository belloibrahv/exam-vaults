'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Check, Copy, Download, Eye, Link2, Mail, Share2, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/misc';
import { cn } from '@/lib/utils';

type Props = {
  trigger?: ReactNode;
  /** Pre-written message the learner can post alongside the link. */
  message: string;
  defaultOpen?: boolean;
} & ({ type: 'EXAM_RESULT'; examAttemptId: string } | { type: 'PROGRESS' });

interface LinkState {
  token: string;
  url: string;
  views: number;
}

/* Brand marks drawn inline (monochrome) so we don't pull in icon packs. */
const Icons = {
  linkedin: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07z" />
    </svg>
  ),
  whatsapp: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35zM12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.82 9.82 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41z" />
    </svg>
  ),
  telegram: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M11.94 0A12 12 0 1 0 24 12 12 12 0 0 0 11.94 0zm5.56 8.16-1.85 8.72c-.14.62-.5.77-1.02.48l-2.82-2.08-1.36 1.31c-.15.15-.28.28-.57.28l.2-2.87 5.23-4.73c.23-.2-.05-.31-.35-.11l-6.47 4.07-2.79-.87c-.6-.19-.62-.6.13-.9l10.9-4.2c.5-.18.95.12.77.9z" />
    </svg>
  ),
};

export default function ShareDialog(props: Props) {
  const [open, setOpen] = useState(!!props.defaultOpen);
  const [link, setLink] = useState<LinkState | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => setCanNativeShare(typeof navigator !== 'undefined' && !!navigator.share), []);

  const body = props.type === 'EXAM_RESULT' ? { type: props.type, examAttemptId: props.examAttemptId } : { type: props.type };

  const ensureLink = useCallback(async () => {
    if (link || loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create a share link');
      setLink(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create a share link');
      setOpen(false);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [link, loading]);

  useEffect(() => {
    if (open) ensureLink();
  }, [open, ensureLink]);

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link.url);
    setCopied(true);
    toast.success('Link copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const revoke = async () => {
    if (!link) return;
    const res = await fetch(`/api/share/${link.token}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Link disabled', { description: 'Anyone with the old link will no longer see it.' });
      setLink(null);
      setOpen(false);
    } else {
      toast.error('Could not disable the link');
    }
  };

  const download = async () => {
    if (!link) return;
    const res = await fetch(`/api/share/${link.token}/image`);
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `examvaults-${props.type === 'EXAM_RESULT' ? 'result' : 'progress'}.png`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const nativeShare = async () => {
    if (!link) return;
    try {
      await navigator.share({ title: 'ExamVaults', text: props.message, url: link.url });
    } catch {
      /* user cancelled */
    }
  };

  const enc = encodeURIComponent;
  const targets = link
    ? [
        { key: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(link.url)}`, icon: Icons.linkedin, className: 'hover:text-[#0A66C2]' },
        { key: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${enc(props.message)}&url=${enc(link.url)}`, icon: Icons.x, className: 'hover:text-ink' },
        { key: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(link.url)}`, icon: Icons.facebook, className: 'hover:text-[#1877F2]' },
        { key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${enc(`${props.message} ${link.url}`)}`, icon: Icons.whatsapp, className: 'hover:text-[#25D366]' },
        { key: 'telegram', label: 'Telegram', href: `https://t.me/share/url?url=${enc(link.url)}&text=${enc(props.message)}`, icon: Icons.telegram, className: 'hover:text-[#229ED9]' },
        { key: 'email', label: 'Email', href: `mailto:?subject=${enc('My ExamVaults progress')}&body=${enc(`${props.message}\n\n${link.url}`)}`, icon: <Mail />, className: 'hover:text-ink' },
      ]
    : [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {props.trigger ?? (
          <Button variant="secondary">
            <Share2 /> Share
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        size="lg"
        title={props.type === 'EXAM_RESULT' ? 'Share your result' : 'Share your progress'}
        description="Public, read-only link. No email or account details are shown. You can disable it anytime."
      >
        <div className="space-y-6 p-6">
          {/* Preview */}
          <div className="relative aspect-[1200/630] overflow-hidden rounded-xl border border-line bg-surface-muted">
            {(!link || !imgLoaded) && <Skeleton className="absolute inset-0 rounded-none" />}
            {link && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/share/${link.token}/image`}
                alt="Share card preview"
                className={cn('h-full w-full object-cover transition-opacity', imgLoaded ? 'opacity-100' : 'opacity-0')}
                onLoad={() => setImgLoaded(true)}
              />
            )}
          </div>

          {/* Link */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Public link</label>
            <div className="flex gap-2">
              <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border border-line-strong bg-surface-muted/50 px-3 text-sm text-ink-secondary">
                <Link2 className="h-4 w-4 shrink-0 text-ink-muted" />
                <span className="truncate">{link?.url ?? 'Generating link…'}</span>
              </div>
              <Button onClick={copy} disabled={!link} variant="dark">
                {copied ? <Check /> : <Copy />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            {link && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-muted">
                <Eye className="h-3.5 w-3.5" /> {link.views} view{link.views === 1 ? '' : 's'}
              </p>
            )}
          </div>

          {/* Networks */}
          <div>
            <p className="mb-2 text-sm font-medium text-ink">Post to</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {targets.map((t) => (
                <a
                  key={t.key}
                  href={t.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-lg border border-line py-3 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-muted/60 [&_svg]:h-5 [&_svg]:w-5',
                    t.className
                  )}
                >
                  {t.icon}
                  {t.label}
                </a>
              ))}
              {!link && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[62px]" />)}
            </div>
          </div>

          <div className="rounded-lg bg-surface-muted/60 p-3 text-sm text-ink-secondary">
            <span className="font-medium text-ink">Suggested caption: </span>
            {props.message}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" size="sm" onClick={revoke} disabled={!link} className="text-danger hover:bg-danger-soft hover:text-danger">
            <Trash2 /> Disable link
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={download} disabled={!link}>
              <Download /> Download image
            </Button>
            {canNativeShare && (
              <Button onClick={nativeShare} disabled={!link}>
                <Share2 /> Share…
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
