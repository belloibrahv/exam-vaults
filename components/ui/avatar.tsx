import { cn } from '@/lib/utils';

const palette = ['bg-ink', 'bg-brand', 'bg-[#1D4ED8]', 'bg-[#0F766E]', 'bg-[#7C3AED]', 'bg-[#B45309]'];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const sizes = { xs: 'h-6 w-6 text-2xs', sm: 'h-8 w-8 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-base', xl: 'h-16 w-16 text-xl' };
  const hash = Array.from(name).reduce((h, ch) => h + ch.charCodeAt(0), 0);
  return (
    <span
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white',
        palette[hash % palette.length],
        sizes[size],
        className
      )}
      aria-hidden
    >
      {initials(name) || '?'}
    </span>
  );
}
