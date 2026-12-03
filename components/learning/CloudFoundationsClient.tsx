'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress, ProgressRing } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  FOUNDATION_LEVELS,
  FoundationTopic,
  cloudFoundationTopics,
  getQuestionCountForLevel,
} from '@/lib/cloud-foundations';

type TopicProgress = {
  level: number;
  bestScore: number;
  attempts: number;
};

type ProgressMap = Record<string, TopicProgress>;

const STORAGE_KEY = 'techvaults-cloud-foundations-progress';

function getDefaultProgress(): ProgressMap {
  return cloudFoundationTopics.reduce<ProgressMap>((acc, topic) => {
    acc[topic.slug] = { level: 1, bestScore: 0, attempts: 0 };
    return acc;
  }, {});
}

function getLevelLabel(level: number) {
  return FOUNDATION_LEVELS[Math.min(level - 1, FOUNDATION_LEVELS.length - 1)];
}

function getMasteryHint(score: number) {
  if (score >= 90) return 'Excellent. Your mastery level increased.';
  if (score >= 75) return 'Solid pass. Review the explanations before moving on.';
  return 'Keep going. Re-read the key ideas and try another round.';
}

function selectQuestions(topic: FoundationTopic, level: number) {
  const count = getQuestionCountForLevel(level, topic.questions.length);
  const easy = topic.questions.filter((question) => question.difficulty === 'easy');
  const medium = topic.questions.filter((question) => question.difficulty === 'medium');
  const hard = topic.questions.filter((question) => question.difficulty === 'hard');

  if (level === 1) return [...easy, ...medium, ...hard].slice(0, count);
  if (level === 2) return [...medium, ...easy, ...hard].slice(0, count);
  return [...hard, ...medium, ...easy].slice(0, count);
}

export default function CloudFoundationsClient() {
  const [activeSlug, setActiveSlug] = useState(cloudFoundationTopics[0].slug);
  const [progress, setProgress] = useState<ProgressMap>(getDefaultProgress);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [levelledUp, setLevelledUp] = useState(false);

  const activeTopic = cloudFoundationTopics.find((topic) => topic.slug === activeSlug) ?? cloudFoundationTopics[0];
  const activeProgress = progress[activeTopic.slug] ?? { level: 1, bestScore: 0, attempts: 0 };

  // The quiz is fixed at the level it started on, so a level-up does not wipe the results on screen.
  const [quizLevel, setQuizLevel] = useState(activeProgress.level);
  const quizQuestions = useMemo(() => selectQuestions(activeTopic, quizLevel), [activeTopic, quizLevel]);

  const answeredCount = quizQuestions.filter((question) => answers[question.id]).length;
  const correctCount = quizQuestions.filter((question) => answers[question.id] === question.correctAnswer).length;
  const score = quizQuestions.length > 0 ? Math.round((correctCount / quizQuestions.length) * 100) : 0;
  const maxLevel = FOUNDATION_LEVELS.length;
  // Mastery starts at 0%: level 1 means nothing has been earned yet.
  const overallMastery = Math.round(
    (Object.values(progress).reduce((total, item) => total + (item.level - 1), 0) / (cloudFoundationTopics.length * (maxLevel - 1))) * 100
  );

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const loaded = { ...getDefaultProgress(), ...JSON.parse(stored) };
        setProgress(loaded);
        setQuizLevel(loaded[cloudFoundationTopics[0].slug]?.level ?? 1);
      }
    } catch (error) {
      console.error('Unable to load cloud foundations progress', error);
    }
  }, []);

  const startRound = (slug: string, level: number) => {
    setAnswers({});
    setSubmitted(false);
    setLevelledUp(false);
    setQuizLevel(level);
    if (slug !== activeSlug) setActiveSlug(slug);
  };

  const selectTopic = (slug: string) => {
    startRound(slug, progress[slug]?.level ?? 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitQuiz = () => {
    if (answeredCount !== quizQuestions.length) return;
    const nextLevel = score >= 90 ? Math.min(activeProgress.level + 1, maxLevel) : activeProgress.level;
    const next = {
      ...progress,
      [activeTopic.slug]: {
        level: nextLevel,
        bestScore: Math.max(activeProgress.bestScore, score),
        attempts: activeProgress.attempts + 1,
      },
    };
    setProgress(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage full or disabled: progress still applies for this session */
    }
    setLevelledUp(nextLevel > activeProgress.level);
    setSubmitted(true);
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <p className="t-overline">Provider-neutral track</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">Cloud Foundations</h1>
            <p className="mt-2 text-sm text-ink-muted sm:text-[15px]">
              The concepts every cloud certification assumes you already know. Read the key ideas, then prove it: quizzes start at 10
              questions and grow as your mastery level rises.
            </p>
          </div>
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-muted/50 p-4">
            <ProgressRing value={overallMastery} size={72} stroke={7} tone={overallMastery === 100 ? 'success' : 'brand'} label="Overall mastery">
              <span className="text-base font-semibold tabular text-ink">{overallMastery}%</span>
            </ProgressRing>
            <div>
              <p className="text-sm font-semibold text-ink">Overall mastery</p>
              <p className="text-xs text-ink-muted">
                {cloudFoundationTopics.length} topics · {maxLevel} levels each
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Topic list */}
        <nav className="space-y-2 lg:sticky lg:top-24 lg:self-start" aria-label="Topics">
          {cloudFoundationTopics.map((topic) => {
            const p = progress[topic.slug] ?? { level: 1, bestScore: 0, attempts: 0 };
            const isActive = topic.slug === activeTopic.slug;
            return (
              <button
                key={topic.slug}
                onClick={() => selectTopic(topic.slug)}
                aria-current={isActive ? 'true' : undefined}
                className={cn(
                  'w-full rounded-xl border p-4 text-left transition-colors',
                  isActive ? 'border-ink bg-surface shadow-card' : 'border-line bg-surface hover:border-line-strong'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-ink">{topic.title}</p>
                  {p.level === maxLevel && <Award className="h-4 w-4 shrink-0 text-success" />}
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  {getLevelLabel(p.level)} · Best {p.bestScore}%
                </p>
                <Progress value={((p.level - 1) / (maxLevel - 1)) * 100} size="sm" tone={p.level === maxLevel ? 'success' : 'brand'} className="mt-3" label={`${topic.title} mastery`} />
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-6">
          {/* Lesson */}
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge size="sm">
                  <Clock /> {activeTopic.estimatedMinutes} min
                </Badge>
                <Badge size="sm">
                  <Brain /> {getLevelLabel(activeProgress.level)}
                </Badge>
                <Badge size="sm">
                  <Target /> {quizQuestions.length}-question quiz
                </Badge>
              </div>
              <h2 className="mt-3 text-xl font-semibold tracking-tight">{activeTopic.title}</h2>
              <p className="mt-1 text-sm text-ink-muted">{activeTopic.summary}</p>
            </div>

            <div className="grid lg:grid-cols-[1fr_300px]">
              <div className="space-y-6 px-5 py-6 sm:px-6">
                <div>
                  <h3 className="flex items-center gap-2 t-heading">
                    <BookOpen className="h-4 w-4 text-brand" /> Key ideas
                  </h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {activeTopic.keyIdeas.map((idea) => (
                      <li key={idea} className="rounded-lg border border-line bg-surface-muted/40 p-3 text-sm leading-6 text-ink-secondary">
                        {idea}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="prose-ev">
                  {activeTopic.deepDive.map((section) => (
                    <section key={section.heading}>
                      <h3>{section.heading}</h3>
                      <p>{section.body}</p>
                    </section>
                  ))}
                </div>
              </div>

              <aside className="space-y-5 border-t border-line bg-surface-muted/40 px-5 py-6 sm:px-6 lg:border-l lg:border-t-0">
                <div>
                  <p className="t-overline">How it fits together</p>
                  <ol className="mt-3 space-y-2">
                    {activeTopic.visual.layers.map((layer, index) => (
                      <li key={layer} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-2xs font-semibold text-ink-inverse">
                          {index + 1}
                        </span>
                        <span className="text-sm text-ink-secondary">{layer}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="t-overline flex items-center gap-1.5">
                    <Layers className="h-3 w-3" /> Sources
                  </p>
                  {activeTopic.sourceNote && <p className="mt-2 text-xs text-ink-muted">{activeTopic.sourceNote}</p>}
                  <ul className="mt-3 space-y-1.5">
                    {activeTopic.sources.map((source) => (
                      <li key={source.url}>
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-brand underline-offset-4 hover:underline"
                        >
                          {source.label} <ExternalLink className="h-3 w-3" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          </Card>

          {/* Quiz */}
          <Card>
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="t-heading">Mastery quiz · {getLevelLabel(quizLevel)}</h2>
                <p className="mt-0.5 text-sm text-ink-muted">Answer every question, then submit. Score 90% or higher to reach the next level.</p>
              </div>
              <div className="flex w-full items-center gap-3 sm:w-48">
                <Progress value={(answeredCount / Math.max(1, quizQuestions.length)) * 100} size="sm" tone="info" label="Questions answered" />
                <span className="text-xs tabular text-ink-muted">
                  {answeredCount}/{quizQuestions.length}
                </span>
              </div>
            </div>

            <ol className="divide-y divide-line">
              {quizQuestions.map((question, index) => {
                const selected = answers[question.id];
                const isCorrect = submitted && selected === question.correctAnswer;
                return (
                  <li key={question.id} className="px-5 py-5 sm:px-6">
                    <p className="flex gap-3 text-[15px] font-medium leading-6 text-ink">
                      <span className="text-ink-muted tabular">{index + 1}.</span>
                      {question.question}
                    </p>
                    <div className="mt-3 grid gap-2 sm:pl-6">
                      {question.options.map((option, oi) => {
                        const isSelected = selected === option.id;
                        const isAnswer = submitted && option.id === question.correctAnswer;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            disabled={submitted}
                            onClick={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}
                            aria-pressed={isSelected}
                            className={cn(
                              'flex items-center gap-3 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors',
                              isAnswer
                                ? 'border-success bg-success-soft text-ink'
                                : submitted && isSelected
                                  ? 'border-danger bg-danger-soft text-ink'
                                  : submitted
                                    ? 'border-line text-ink-muted'
                                    : isSelected
                                      ? 'border-brand bg-brand-soft/60 text-ink'
                                      : 'border-line-strong text-ink-secondary hover:border-ink-muted hover:bg-surface-muted'
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-2xs font-semibold',
                                isSelected && !submitted ? 'border-brand bg-brand text-brand-fg' : 'border-line-strong text-ink-muted'
                              )}
                            >
                              {String.fromCharCode(65 + oi)}
                            </span>
                            {option.text}
                          </button>
                        );
                      })}
                    </div>
                    {submitted && (
                      <div className={cn('mt-3 rounded-lg px-4 py-3 text-sm sm:ml-6', isCorrect ? 'bg-success-soft' : 'bg-danger-soft')}>
                        <p className={cn('flex items-center gap-2 font-semibold', isCorrect ? 'text-success' : 'text-danger')}>
                          {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                          {isCorrect ? 'Correct' : 'Review this concept'}
                        </p>
                        <p className="mt-1 leading-6 text-ink-secondary">{question.explanation}</p>
                        <p className="mt-1.5 text-xs text-ink-muted">Source: {question.source}</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-col gap-4 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              {submitted ? (
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold tabular',
                      score >= 90 ? 'bg-success-soft text-success' : score >= 75 ? 'bg-warning-soft text-warning' : 'bg-danger-soft text-danger'
                    )}
                  >
                    {score}%
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {levelledUp ? `Level up: ${getLevelLabel(activeProgress.level)}` : `${correctCount} of ${quizQuestions.length} correct`}
                    </p>
                    <p className="text-sm text-ink-muted">{getMasteryHint(score)}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  {answeredCount === quizQuestions.length ? 'All answered. Submit when ready.' : `${quizQuestions.length - answeredCount} question${quizQuestions.length - answeredCount === 1 ? '' : 's'} left.`}
                </p>
              )}
              <div className="flex gap-2">
                {submitted ? (
                  levelledUp ? (
                    <Button onClick={() => startRound(activeTopic.slug, activeProgress.level)}>
                      Start {getLevelLabel(activeProgress.level)} quiz <ArrowRight />
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={() => startRound(activeTopic.slug, activeProgress.level)}>
                      <RotateCcw /> Try again
                    </Button>
                  )
                ) : (
                  <Button onClick={submitQuiz} disabled={answeredCount !== quizQuestions.length}>
                    <CheckCircle2 /> Submit quiz
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
