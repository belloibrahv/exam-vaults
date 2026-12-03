/** Exam rules shared by the start page and the grading API. */

/** Practice exam length by certification level. */
export function examSizeFor(levelName: string) {
  switch (levelName) {
    case 'Foundational':
      return 50;
    case 'Associate':
      return 60;
    case 'Professional':
      return 75;
    default:
      return 90;
  }
}

/** Cooldown after a failed attempt. Builds the discipline of reviewing before retrying. */
export const RETAKE_COOLDOWN_MS = 2 * 60 * 60 * 1000;

/** Time limit scaled from the real exam: same seconds-per-question pace. */
export function timeLimitSeconds(cert: { examDuration: number; questionCount: number }, servedQuestions: number) {
  const perQuestion = (cert.examDuration * 60) / Math.max(1, cert.questionCount);
  return Math.max(10 * 60, Math.round(perQuestion * servedQuestions));
}

export function isAnswerCorrect(selected: string[], correct: string[]) {
  if (selected.length !== correct.length) return false;
  const s = new Set(selected);
  return correct.every((c) => s.has(c));
}

export function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}
