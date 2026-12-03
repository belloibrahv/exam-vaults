/**
 * Rank ladder. Pure and client-safe.
 * Ranks are earned through consistent, verified work, never purchased.
 */
export const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2200, 3000, 4000, 5200];

export const RANKS = [
  { level: 1, title: 'Recruit', motto: 'You showed up. That is step one.' },
  { level: 2, title: 'Cadet', motto: 'Building the habit.' },
  { level: 3, title: 'Apprentice', motto: 'Learning the fundamentals properly.' },
  { level: 4, title: 'Practitioner', motto: 'Applying, not memorising.' },
  { level: 5, title: 'Operator', motto: 'Consistent under pressure.' },
  { level: 6, title: 'Specialist', motto: 'Depth over shortcuts.' },
  { level: 7, title: 'Architect', motto: 'Seeing the whole system.' },
  { level: 8, title: 'Expert', motto: 'Others learn from your standard.' },
  { level: 9, title: 'Master', motto: 'Discipline is now identity.' },
  { level: 10, title: 'Vault Master', motto: 'Clean work. Clean mindset. Clean results.' },
] as const;

export function levelFromXP(totalXP: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVEL_THRESHOLDS[i]) return i + 1;
  }
  return 1;
}

export function rankFor(level: number) {
  return RANKS[Math.max(0, Math.min(RANKS.length - 1, level - 1))];
}

export function levelProgress(totalXP: number) {
  const level = levelFromXP(totalXP);
  const floor = LEVEL_THRESHOLDS[level - 1] ?? 0;
  const ceil = LEVEL_THRESHOLDS[level];
  if (ceil === undefined) {
    return { level, percent: 100, intoLevel: totalXP - floor, toNext: 0, nextAt: null as number | null };
  }
  return {
    level,
    percent: Math.round(((totalXP - floor) / (ceil - floor)) * 100),
    intoLevel: totalXP - floor,
    toNext: ceil - totalXP,
    nextAt: ceil,
  };
}

/** The discipline code every learner signs when they commit to a plan. */
export const DISCIPLINE_CODE = [
  { title: 'Show up daily', body: 'Small, consistent sessions beat occasional marathons. Protect your streak.' },
  { title: 'Own every result', body: 'A low score is information, not identity. No excuses, only adjustments.' },
  { title: 'Learn from every miss', body: 'Review each wrong answer until you can explain why the right one is right.' },
  { title: 'Measure, don’t guess', body: 'Trust your readiness score, not your feelings. Book the exam when the data says so.' },
  { title: 'Finish what you start', body: 'Complete the path. Sit the exam. Close the loop.' },
] as const;
