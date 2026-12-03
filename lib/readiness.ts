/**
 * Exam Readiness Index (0-100). Pure and client-safe.
 *
 * Blends four signals so learners see an honest, single answer to
 * "am I ready to book the exam?":
 *   - Performance  (45%): recent practice-exam scores, weighted to the latest
 *   - Coverage     (25%): share of the learning path completed
 *   - Consistency  (15%): active days in the last 14
 *   - Accuracy     (15%): knowledge-check accuracy
 */
export interface ReadinessInput {
  recentScores: number[]; // newest first, 0-100
  passingScore: number; // e.g. 70
  lessonsCompleted: number;
  lessonsTotal: number;
  activeDaysLast14: number;
  knowledgeCorrect: number;
  knowledgeTotal: number;
}

export type ReadinessBand = 'not-started' | 'building' | 'developing' | 'almost' | 'ready';

export interface Readiness {
  score: number;
  band: ReadinessBand;
  label: string;
  guidance: string;
  components: { key: string; label: string; value: number; weight: number }[];
}

const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function computeReadiness(input: ReadinessInput): Readiness {
  const scores = input.recentScores.slice(0, 5);
  let performance = 0;
  if (scores.length) {
    // Exponentially weight newer attempts; scale so that hitting pass mark + 10 = 100.
    const weights = scores.map((_, i) => Math.pow(0.6, i));
    const avg = scores.reduce((s, v, i) => s + v * weights[i], 0) / weights.reduce((a, b) => a + b, 0);
    performance = clamp((avg / Math.min(100, input.passingScore + 10)) * 100);
  }
  const coverage = input.lessonsTotal > 0 ? clamp((input.lessonsCompleted / input.lessonsTotal) * 100) : scores.length ? 100 : 0;
  const consistency = clamp((input.activeDaysLast14 / 10) * 100); // 10 of 14 days = full marks
  const accuracy =
    input.knowledgeTotal > 0 ? clamp((input.knowledgeCorrect / input.knowledgeTotal) * 100) : performance;

  const components = [
    { key: 'performance', label: 'Practice performance', value: Math.round(performance), weight: 45 },
    { key: 'coverage', label: 'Syllabus coverage', value: Math.round(coverage), weight: 25 },
    { key: 'consistency', label: 'Consistency (14 days)', value: Math.round(consistency), weight: 15 },
    { key: 'accuracy', label: 'Knowledge-check accuracy', value: Math.round(accuracy), weight: 15 },
  ];
  const score = Math.round(components.reduce((s, c) => s + (c.value * c.weight) / 100, 0));

  const nothingYet = !scores.length && input.lessonsCompleted === 0 && input.knowledgeTotal === 0;
  if (nothingYet) {
    return {
      score: 0,
      band: 'not-started',
      label: 'Not started',
      guidance: 'Commit to a plan and complete your first lesson today. Momentum starts with one session.',
      components,
    };
  }
  if (score >= 85)
    return { score, band: 'ready', label: 'Exam ready', guidance: 'Your data says you are ready. Book the exam and keep a light daily review until exam day.', components };
  if (score >= 70)
    return { score, band: 'almost', label: 'Almost ready', guidance: 'Close the gap: drill your weakest domain and sit one more full practice exam.', components };
  if (score >= 50)
    return { score, band: 'developing', label: 'Developing', guidance: 'Good foundation. Finish the learning path and review every missed question.', components };
  return { score, band: 'building', label: 'Building foundations', guidance: 'Focus on daily lessons and knowledge checks before attempting full exams.', components };
}

export const bandTone: Record<ReadinessBand, 'ink' | 'danger' | 'warning' | 'brand' | 'success'> = {
  'not-started': 'ink',
  building: 'danger',
  developing: 'warning',
  almost: 'brand',
  ready: 'success',
};
