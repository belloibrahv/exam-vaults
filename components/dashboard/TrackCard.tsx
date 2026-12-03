import Link from 'next/link';
import { BookOpen, CheckCircle2, Clock, FileQuestion, Lock, Play, Star } from 'lucide-react';
import CloudProviderLogo from '@/components/CloudProviderLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { Track } from '@/lib/learner';
import { bandTone } from '@/lib/readiness';

const levelTone: Record<string, 'success' | 'info' | 'brand' | 'dark' | 'neutral'> = {
  Foundational: 'success',
  Associate: 'info',
  Professional: 'brand',
  Expert: 'dark',
  Specialty: 'dark',
};

export default function TrackCard({ track, committed }: { track: Track; committed?: boolean }) {
  const learnPct = track.lessonsTotal ? Math.round((track.lessonsCompleted / track.lessonsTotal) * 100) : 0;
  const hasQuestions = track.questionCount > 0;
  const tone = bandTone[track.readiness.band];

  return (
    <Card interactive className="flex h-full flex-col">
      <div className="flex-1 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface">
            <CloudProviderLogo provider={track.provider.slug} size={22} />
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            {committed && (
              <Badge tone="dark" size="sm">
                <Star /> Committed
              </Badge>
            )}
            {track.passed ? (
              <Badge tone="success" size="sm">
                <CheckCircle2 /> Passed
              </Badge>
            ) : (
              <Badge tone={levelTone[track.level.name] ?? 'neutral'} size="sm">
                {track.level.name}
              </Badge>
            )}
          </div>
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          {track.provider.name} · {track.code}
        </p>
        <h3 className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug text-ink">{track.name}</h3>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted">
          <span className="flex items-center gap-1">
            <FileQuestion className="h-3.5 w-3.5" /> {track.questionCount} questions
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {track.examDuration} min
          </span>
          <span>Pass {track.passingScore}%</span>
        </div>

        <div className="mt-5 space-y-3">
          {track.lessonsTotal > 0 && (
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-ink-muted">Learning path</span>
                <span className="font-medium text-ink tabular">
                  {track.lessonsCompleted}/{track.lessonsTotal}
                </span>
              </div>
              <Progress value={learnPct} size="sm" tone={learnPct === 100 ? 'success' : 'ink'} />
            </div>
          )}
          {track.engaged && (
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-ink-muted">Readiness · {track.readiness.label}</span>
                <span className="font-medium text-ink tabular">{track.readiness.score}%</span>
              </div>
              <Progress value={track.readiness.score} size="sm" tone={tone === 'ink' ? 'ink' : tone} />
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-2 border-t border-line p-4">
        {track.locked ? (
          <>
            <Button asChild size="sm" className="flex-1">
              <Link href={`/dashboard/learning/${track.slug}`}>
                <BookOpen /> {track.lessonsCompleted ? 'Continue course' : 'Start course'}
              </Link>
            </Button>
            <Button size="sm" variant="secondary" disabled aria-label="Practice exam locked until the course is complete">
              <Lock />
            </Button>
          </>
        ) : hasQuestions ? (
          <>
            <Button asChild size="sm" className="flex-1">
              <Link href={`/exam/start?certificationId=${track.id}`}>
                <Play /> {track.attempts ? 'Practice again' : 'Start practice'}
              </Link>
            </Button>
            {track.lessonsTotal > 0 && (
              <Button asChild size="sm" variant="secondary">
                <Link href={`/dashboard/learning/${track.slug}`}>
                  <BookOpen />
                </Link>
              </Button>
            )}
          </>
        ) : (
          <Button size="sm" variant="subtle" className="flex-1" disabled>
            Questions coming soon
          </Button>
        )}
      </div>
    </Card>
  );
}
