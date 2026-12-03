import { ImageResponse } from 'next/og';
import { loadSharePayload, type SharePayload } from '@/lib/share';

export const runtime = 'nodejs';

const RED = '#BC0004';
const INK = '#111114';
const MUTED = '#787884';
const LINE = '#E6E6EA';

function Frame({ children, eyebrow }: { children: React.ReactNode; eyebrow: string }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#FFFFFF', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', height: 10, width: '100%', background: RED }} />
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '56px 72px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 10, background: RED, color: '#fff', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800 }}>
              EV
            </div>
            <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, color: INK }}>ExamVaults</div>
          </div>
          <div style={{ display: 'flex', fontSize: 20, color: MUTED, letterSpacing: 2, textTransform: 'uppercase' }}>{eyebrow}</div>
        </div>
        {children}
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `2px solid ${LINE}`, paddingTop: 22, fontSize: 20, color: MUTED }}>
          <div style={{ display: 'flex' }}>Clean work · Clean mindset · Clean results</div>
          <div style={{ display: 'flex' }}>by Techvaults</div>
        </div>
      </div>
    </div>
  );
}

function ResultCard(p: Extract<SharePayload, { type: 'EXAM_RESULT' }>) {
  const r = p.result;
  const tone = r.passed ? '#15803D' : RED;
  return (
    <Frame eyebrow="Practice exam result">
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 64 }}>
        <div style={{ display: 'flex', width: 280, height: 280, borderRadius: 999, border: `18px solid ${tone}`, alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 96, fontWeight: 800, color: INK, lineHeight: 1 }}>{r.score}%</div>
          <div style={{ display: 'flex', fontSize: 22, color: MUTED, marginTop: 8 }}>Pass mark {r.passingScore}%</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', padding: '8px 18px', borderRadius: 999, background: r.passed ? '#ECFDF3' : '#FDECEC', color: tone, fontSize: 24, fontWeight: 700 }}>
            {r.passed ? 'PASSED' : 'IN TRAINING'}
          </div>
          <div style={{ display: 'flex', fontSize: 52, fontWeight: 800, color: INK, marginTop: 20, lineHeight: 1.1 }}>{r.certification}</div>
          <div style={{ display: 'flex', fontSize: 26, color: MUTED, marginTop: 10 }}>
            {r.provider} · {r.code} · {r.correct}/{r.total} correct
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: INK, marginTop: 30, fontWeight: 600 }}>
            {p.learner.name} · {p.learner.rank}
          </div>
        </div>
      </div>
    </Frame>
  );
}

function ProgressCard(p: Extract<SharePayload, { type: 'PROGRESS' }>) {
  const g = p.progress;
  const stats = [
    { label: 'Day streak', value: String(p.learner.streak) },
    { label: 'Lessons', value: String(g.lessonsCompleted) },
    { label: 'Practice exams', value: String(g.examsCompleted) },
    { label: 'Achievements', value: String(g.achievements) },
  ];
  return (
    <Frame eyebrow="Certification progress">
      <div style={{ display: 'flex', flex: 1, flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', fontSize: 28, color: MUTED, marginTop: 24 }}>{p.learner.rank} · Level {p.learner.level}</div>
        <div style={{ display: 'flex', fontSize: 64, fontWeight: 800, color: INK, marginTop: 6 }}>{p.learner.name}</div>
        {g.focus && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 22 }}>
            <div style={{ display: 'flex', fontSize: 30, color: INK }}>
              {g.focus.readiness}% ready for {g.focus.name}
            </div>
            <div style={{ display: 'flex', width: 300, height: 16, borderRadius: 99, background: '#ECECEF' }}>
              <div style={{ display: 'flex', width: `${Math.max(4, g.focus.readiness)}%`, height: 16, borderRadius: 99, background: RED }} />
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 20, marginTop: 40 }}>
          {stats.map((s) => (
            <div key={s.label} style={{ display: 'flex', flexDirection: 'column', flex: 1, border: `2px solid ${LINE}`, borderRadius: 18, padding: '20px 24px' }}>
              <div style={{ display: 'flex', fontSize: 48, fontWeight: 800, color: INK }}>{s.value}</div>
              <div style={{ display: 'flex', fontSize: 22, color: MUTED }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  const payload = await loadSharePayload(params.token);
  if (!payload) return new Response('Not found', { status: 404 });
  return new ImageResponse(payload.type === 'EXAM_RESULT' ? <ResultCard {...payload} /> : <ProgressCard {...payload} />, {
    width: 1200,
    height: 630,
    headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' },
  });
}
