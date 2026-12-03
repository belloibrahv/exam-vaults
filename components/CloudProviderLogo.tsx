import Image from 'next/image';
import { cn } from '@/lib/utils';

interface CloudProviderLogoProps {
  provider: string; // 'aws' | 'azure' | 'gcp' (unknown slugs fall back to a neutral mark)
  size?: number;
  className?: string;
  /** 'mark' = compact square badge (default for small sizes); 'wordmark' = full logo. */
  variant?: 'mark' | 'wordmark';
}

const PROVIDERS: Record<string, { name: string; logo: string; mark: string; bg: string; fg: string }> = {
  aws: {
    name: 'Amazon Web Services',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
    mark: 'aws',
    bg: '#232F3E',
    fg: '#FF9900',
  },
  azure: {
    name: 'Microsoft Azure',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Microsoft_Azure.svg',
    mark: 'Az',
    bg: '#0078D4',
    fg: '#FFFFFF',
  },
  gcp: {
    name: 'Google Cloud',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/Google_Cloud_logo.svg',
    mark: 'GC',
    bg: '#FFFFFF',
    fg: '#4285F4',
  },
};

export default function CloudProviderLogo({ provider, size = 120, className = '', variant }: CloudProviderLogoProps) {
  const p = PROVIDERS[provider?.toLowerCase()];
  const mode = variant ?? (size <= 40 ? 'mark' : 'wordmark');

  if (!p || mode === 'mark') {
    return (
      <span
        role="img"
        aria-label={p?.name ?? provider}
        title={p?.name ?? provider}
        className={cn('inline-flex shrink-0 select-none items-center justify-center font-bold tracking-tight', provider === 'gcp' && 'ring-1 ring-inset ring-line', className)}
        style={{
          width: size,
          height: size,
          borderRadius: Math.max(4, size * 0.24),
          background: p?.bg ?? 'rgb(var(--surface-muted))',
          color: p?.fg ?? 'rgb(var(--ink-secondary))',
          fontSize: Math.max(7, size * (p?.mark.length === 3 ? 0.34 : 0.4)),
          lineHeight: 1,
        }}
      >
        {p?.mark ?? provider?.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <div className={cn('relative', className)} style={{ width: size, height: size * 0.4 }}>
      <Image src={p.logo} alt={p.name} fill className="object-contain" sizes={`${size}px`} />
    </div>
  );
}
