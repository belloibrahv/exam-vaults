'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Flame,
  LayoutGrid,
  LogOut,
  Menu,
  Medal,
  Shield,
  Share2,
  Target,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import ExamVaultsLogo from '@/components/ExamVaultsLogo';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useMe } from './useMe';

export interface ShellUser {
  name: string;
  email: string;
  role: string;
}

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: LayoutGrid, exact: true },
  { href: '/dashboard/commitment', label: 'Commitment', icon: Target },
  { href: '/dashboard/learning', label: 'Learn', icon: BookOpen },
  { href: '/dashboard/exams', label: 'Practice exams', icon: ClipboardCheck },
  { href: '/dashboard/progress', label: 'Progress', icon: BarChart3 },
  { href: '/dashboard/leaderboard', label: 'Leaderboard', icon: Trophy },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
}

function SidebarContent({ user, onNavigate }: { user: ShellUser; onNavigate?: () => void }) {
  const pathname = usePathname() || '';
  const me = useMe();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Link href="/dashboard" onClick={onNavigate} className="rounded-md" aria-label="ExamVaults home">
          <ExamVaultsLogo size={30} variant="full" />
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2 scrollbar-thin" aria-label="Main">
        <p className="t-overline px-3 pb-2 pt-3">Workspace</p>
        {NAV.map(({ href, label, icon: Icon, exact }) => {
          const active = isActive(pathname, href, exact);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active ? 'bg-surface-muted text-ink' : 'text-ink-secondary hover:bg-surface-muted/70 hover:text-ink'
              )}
            >
              <Icon className={cn('h-[18px] w-[18px]', active ? 'text-brand' : 'text-ink-muted group-hover:text-ink-secondary')} />
              {label}
              {href === '/dashboard' && me?.missions && (
                <span className="ml-auto text-2xs font-semibold text-ink-muted tabular">
                  {me.missions.completed}/{me.missions.total}
                </span>
              )}
            </Link>
          );
        })}
        {user.role === 'ADMIN' && (
          <>
            <p className="t-overline px-3 pb-2 pt-5">Administration</p>
            <Link
              href="/admin"
              onClick={onNavigate}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-muted/70 hover:text-ink"
            >
              <Shield className="h-[18px] w-[18px] text-ink-muted" /> Admin console
            </Link>
          </>
        )}
      </nav>

      {/* Rank card */}
      {me && (
        <div className="m-3 rounded-xl border border-line bg-surface-muted/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="t-overline">Rank</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {me.rank} <span className="font-normal text-ink-muted">· L{me.level}</span>
              </p>
            </div>
            <Medal className="h-5 w-5 text-brand" />
          </div>
          <Progress value={me.levelPercent} size="sm" className="mt-3" label="Level progress" />
          <p className="mt-2 text-2xs text-ink-muted tabular">
            {me.xpToNext > 0 ? `${me.xpToNext.toLocaleString()} XP to next rank` : 'Highest rank reached'}
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-line px-5 py-4 text-ink-muted">
        <span className="text-2xs">Built by</span>
        <Image src="/images/logo.png" alt="Techvaults" width={72} height={18} className="h-4 w-auto opacity-70" />
      </div>
    </div>
  );
}

export default function AppShell({
  user,
  title,
  children,
  bare = false,
}: {
  user: ShellUser;
  title?: string;
  children: ReactNode;
  /** When true, the page manages its own width/padding. */
  bare?: boolean;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const me = useMe();

  return (
    <div className="min-h-dvh bg-canvas">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
        <SidebarContent user={user} />
      </aside>

      {/* Mobile sidebar */}
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent title="Navigation" side="left" className="w-72">
          <SidebarContent user={user} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Dialog>

      <div className="min-w-0 lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-md supports-[backdrop-filter]:bg-surface/75">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu />
            </Button>
            <div className="lg:hidden">
              <ExamVaultsLogo size={26} variant="icon" />
            </div>
            {title && (
              <nav className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex" aria-label="Breadcrumb">
                <Link href="/dashboard" className="text-ink-muted hover:text-ink">
                  Home
                </Link>
                {title !== 'Overview' && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
                    <span className="truncate font-medium text-ink">{title}</span>
                  </>
                )}
              </nav>
            )}

            <div className="ml-auto flex items-center gap-2">
              {me && user.role !== 'ADMIN' && (
                <>
                  <Tooltip content={me.streak > 0 ? `${me.streak}-day streak. Best: ${me.longestStreak}` : 'Start a streak today'}>
                    <div
                      className={cn(
                        'flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular',
                        me.streak > 0 ? 'border-[#F97316]/25 bg-[#FFF4EC] text-[#C2410C]' : 'border-line text-ink-muted'
                      )}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      {me.streak}
                    </div>
                  </Tooltip>
                  <Tooltip content={`${me.rank} · ${me.totalXP.toLocaleString()} XP total`}>
                    <div className="hidden h-8 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-semibold text-ink tabular sm:flex">
                      <span className="text-brand">L{me.level}</span>
                      <span className="text-ink-muted">·</span>
                      {me.totalXP.toLocaleString()} XP
                    </div>
                  </Tooltip>
                </>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="ml-1 flex items-center gap-2 rounded-full p-0.5 transition-shadow focus-visible:shadow-focus focus-visible:outline-none" aria-label="Account menu">
                    <Avatar name={user.name} size="sm" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-64">
                  <DropdownMenuLabel>
                    <div className="flex items-center gap-3">
                      <Avatar name={user.name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                        <p className="truncate text-xs text-ink-muted">{user.email}</p>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/progress">
                      <UserIcon /> My progress
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/progress?share=1">
                      <Share2 /> Share my progress
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/commitment">
                      <Target /> My commitment
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => signOut({ callbackUrl: '/' })}>
                    <LogOut /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className={cn('min-w-0', !bare && 'mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8')}>{children}</main>
      </div>
    </div>
  );
}
