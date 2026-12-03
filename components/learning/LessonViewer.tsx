'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Circle,
  Clock,
  ClipboardCheck,
  ListTree,
  Lock,
  StickyNote,
  Trophy,
} from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import NotesPanel from '@/components/learning/NotesPanel';
import KnowledgeCheck from '@/components/learning/KnowledgeCheck';
import XPNotification, { useXPNotification } from '@/components/gamification/XPNotification';
import { refreshMe } from '@/components/shell/useMe';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tooltip } from '@/components/ui/tooltip';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface LessonLite {
  id: string;
  slug: string;
  title: string;
  estimatedTime: number;
  moduleId: string;
  userProgress: Array<{ completed: boolean }>;
}

interface LessonViewerProps {
  certification: any;
  currentModule: any;
  currentLesson: any;
  allLessons: LessonLite[];
  previousLesson: LessonLite | null;
  nextLesson: LessonLite | null;
  currentIndex: number;
  totalLessons: number;
  userId: string;
}

const done = (l: { userProgress: Array<{ completed: boolean }> }) => !!l.userProgress[0]?.completed;

export default function LessonViewer({
  certification,
  currentModule,
  currentLesson,
  allLessons,
  previousLesson,
  nextLesson,
  currentIndex,
  totalLessons,
}: LessonViewerProps) {
  const router = useRouter();
  const base = `/dashboard/learning/${certification.slug}`;
  const [completed, setCompleted] = useState(done(currentLesson));
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [checks, setChecks] = useState({ total: 0, answered: 0, correct: 0 });
  const { notification, showNotification, hideNotification } = useXPNotification();

  useEffect(() => {
    setCompleted(done(currentLesson));
    setCompleteError('');
    setTocOpen(false);
    fetch(`/api/learning/bookmarks?lessonId=${currentLesson.id}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((b) => setBookmarked(Array.isArray(b) && b.length > 0))
      .catch(() => {});
  }, [currentLesson]);

  const onStatusChange = useCallback((s: { total: number; answered: number; correct: number }) => setChecks(s), []);

  // Completed count reflects real progress, including this lesson if just completed.
  const completedCount = allLessons.filter((l) => (l.id === currentLesson.id ? completed : done(l))).length;
  const overall = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;
  const checksPending = checks.total > 0 && checks.answered < checks.total;

  const modules = useMemo(
    () =>
      certification.learningModules.map((m: any) => {
        const lessons = allLessons.filter((l) => l.moduleId === m.id);
        const finished = lessons.filter((l) => (l.id === currentLesson.id ? completed : done(l))).length;
        return { id: m.id, title: m.title, lessons, finished };
      }),
    [certification.learningModules, allLessons, currentLesson.id, completed]
  );

  const toggleBookmark = async () => {
    setBookmarkBusy(true);
    try {
      const res = bookmarked
        ? await fetch(`/api/learning/bookmarks?lessonId=${currentLesson.id}`, { method: 'DELETE' })
        : await fetch('/api/learning/bookmarks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lessonId: currentLesson.id, title: currentLesson.title, description: `Lesson from ${currentModule.title}` }),
          });
      if (res.ok) setBookmarked(!bookmarked);
    } finally {
      setBookmarkBusy(false);
    }
  };

  const markComplete = async () => {
    if (completed || completing) return;
    setCompleting(true);
    setCompleteError('');
    try {
      const res = await fetch('/api/learning/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId: currentLesson.id, completed: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCompleteError(data.error || 'Could not save your progress. Try again.');
        return;
      }
      setCompleted(true);
      if (data.xpAwarded > 0) showNotification(data.xpAwarded, 'Lesson completed');
      refreshMe();
      router.refresh();
    } finally {
      setCompleting(false);
    }
  };

  const toc = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line p-4">
        <div className="flex items-center gap-3">
          <CloudProviderLogo provider={certification.provider.slug} size={28} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{certification.name}</p>
            <p className="truncate text-xs text-ink-muted">{certification.provider.displayName}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-ink-muted">Path progress</span>
          <span className="font-semibold text-ink tabular">
            {completedCount}/{totalLessons}
          </span>
        </div>
        <Progress value={overall} size="sm" className="mt-2" label="Learning path progress" />
      </div>

      <nav className="flex-1 overflow-y-auto p-2 scrollbar-thin" aria-label="Lessons">
        {modules.map((m: any, mi: number) => (
          <div key={m.id} className="mb-2">
            <div className="flex items-center justify-between px-2 pb-1 pt-3">
              <p className="t-overline truncate">
                {mi + 1}. {m.title}
              </p>
              <span className="text-2xs text-ink-muted tabular">
                {m.finished}/{m.lessons.length}
              </span>
            </div>
            {m.lessons.map((l: LessonLite) => {
              const isCurrent = l.id === currentLesson.id;
              const isDone = isCurrent ? completed : done(l);
              return (
                <Link
                  key={l.id}
                  href={`${base}/lessons/${l.slug}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-2 py-2 text-sm transition-colors',
                    isCurrent ? 'bg-surface-muted font-medium text-ink' : 'text-ink-secondary hover:bg-surface-muted/70 hover:text-ink'
                  )}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <Circle className={cn('h-4 w-4 shrink-0', isCurrent ? 'text-brand' : 'text-line-strong')} />
                  )}
                  <span className="flex-1 truncate">{l.title}</span>
                  <span className="text-2xs text-ink-muted tabular">{l.estimatedTime}m</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-line p-2">
        <Link href={base} className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink-secondary hover:bg-surface-muted hover:text-ink">
          <ListTree className="h-4 w-4 text-ink-muted" /> Certification overview
        </Link>
        <Link
          href={`/exam/start?certificationId=${certification.id}`}
          className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          {overall === 100 ? <ClipboardCheck className="h-4 w-4 text-ink-muted" /> : <Lock className="h-4 w-4 text-ink-muted" />}
          Practice exam
          {overall < 100 && <span className="ml-auto text-2xs text-ink-muted">Locked</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100dvh-4rem)]">
      {/* Curriculum rail (desktop) */}
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-72 shrink-0 border-r border-line bg-surface xl:block">{toc}</aside>

      {/* Curriculum sheet (mobile / tablet) */}
      <Dialog open={tocOpen} onOpenChange={setTocOpen}>
        <SheetContent title="Lessons" side="left" className="w-80 max-w-[85vw]">
          {toc}
        </SheetContent>
      </Dialog>

      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" className="xl:hidden" onClick={() => setTocOpen(true)}>
              <ListTree /> Lessons
            </Button>
            <Link href={base} className="hidden items-center gap-1.5 text-sm text-ink-muted hover:text-ink xl:flex">
              <ArrowLeft className="h-3.5 w-3.5" /> {certification.name}
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <Tooltip content="Notes">
                <Button variant="ghost" size="icon-sm" onClick={() => setNotesOpen(true)} aria-label="Open notes">
                  <StickyNote />
                </Button>
              </Tooltip>
              <Tooltip content={bookmarked ? 'Remove bookmark' : 'Bookmark lesson'}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleBookmark}
                  disabled={bookmarkBusy}
                  aria-pressed={bookmarked}
                  aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
                  className={cn(bookmarked && 'text-brand hover:text-brand')}
                >
                  <Bookmark className={cn(bookmarked && 'fill-current')} />
                </Button>
              </Tooltip>
            </div>
          </div>

          {/* Header */}
          <header className="mt-6">
            <p className="t-overline">
              {currentModule.title} · Lesson {currentIndex + 1} of {totalLessons}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">{currentLesson.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> {currentLesson.estimatedTime} min
              </span>
              {completed && (
                <Badge tone="success" size="sm">
                  <CheckCircle2 /> Completed
                </Badge>
              )}
            </div>
          </header>

          {/* Content */}
          <Card className="mt-6 px-5 py-6 sm:px-8 sm:py-8">
            <article className="prose-ev">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  table: ({ children }) => (
                    <div className="my-5 overflow-x-auto">
                      <table className="!my-0">{children}</table>
                    </div>
                  ),
                  pre: ({ children }) => (
                    <pre className="my-5 overflow-x-auto rounded-lg bg-surface-muted p-4 text-[13px] [&_code]:bg-transparent [&_code]:p-0">{children}</pre>
                  ),
                  a: ({ children, href }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline-offset-4 hover:underline">
                      {children}
                    </a>
                  ),
                }}
              >
                {currentLesson.content}
              </ReactMarkdown>
            </article>
          </Card>

          {/* Knowledge check */}
          <div className="mt-6">
            <KnowledgeCheck lessonId={currentLesson.id} onXP={showNotification} onStatusChange={onStatusChange} />
          </div>

          {/* Completion */}
          <Card className="mt-6 p-5 sm:p-6">
            {completed ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success-soft text-success">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="t-heading">Lesson complete</p>
                    <p className="text-sm text-ink-muted tabular">
                      {completedCount} of {totalLessons} lessons done{overall === 100 ? '. The practice exam is unlocked.' : '.'}
                    </p>
                  </div>
                </div>
                {nextLesson ? (
                  <Button asChild>
                    <Link href={`${base}/lessons/${nextLesson.slug}`}>
                      Next lesson <ArrowRight />
                    </Link>
                  </Button>
                ) : overall === 100 ? (
                  <Button asChild>
                    <Link href={`/exam/start?certificationId=${certification.id}`}>
                      <Trophy /> Take the practice exam
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="secondary">
                    <Link href={`${base}?tab=curriculum`}>See remaining lessons</Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="t-heading">Finished reading?</p>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    {checksPending
                      ? `Answer the knowledge check first (${checks.answered}/${checks.total} answered).`
                      : 'Mark the lesson complete to log progress toward unlocking the exam.'}
                  </p>
                  {completeError && <p className="mt-2 text-sm text-danger">{completeError}</p>}
                </div>
                <Button onClick={markComplete} loading={completing} disabled={checksPending}>
                  <CheckCircle2 /> Mark complete
                </Button>
              </div>
            )}
          </Card>

          {/* Pager */}
          <nav className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Lesson navigation">
            {previousLesson ? (
              <Link
                href={`${base}/lessons/${previousLesson.slug}`}
                className="group rounded-xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-line-strong"
              >
                <span className="flex items-center gap-1 text-xs text-ink-muted">
                  <ArrowLeft className="h-3 w-3" /> Previous
                </span>
                <span className="mt-1 block truncate text-sm font-medium text-ink">{previousLesson.title}</span>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {nextLesson && (
              <Link
                href={`${base}/lessons/${nextLesson.slug}`}
                className="group rounded-xl border border-line bg-surface p-4 text-right shadow-card transition-colors hover:border-line-strong"
              >
                <span className="flex items-center justify-end gap-1 text-xs text-ink-muted">
                  Next <ArrowRight className="h-3 w-3" />
                </span>
                <span className="mt-1 block truncate text-sm font-medium text-ink">{nextLesson.title}</span>
              </Link>
            )}
          </nav>
        </div>
      </div>

      <NotesPanel lessonId={currentLesson.id} lessonTitle={currentLesson.title} isOpen={notesOpen} onClose={() => setNotesOpen(false)} />
      <XPNotification xp={notification.xp} message={notification.message} show={notification.show} onHide={hideNotification} />
    </div>
  );
}
