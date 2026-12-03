import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ShareType } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { ApiError, handler, requireUser } from '@/lib/api';
import { getOrCreateShareLink, shareUrl } from '@/lib/share';

const createSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('EXAM_RESULT'), examAttemptId: z.string().min(1) }),
  z.object({ type: z.literal('PROGRESS') }),
]);

/** List the learner's share links (so they can see views and revoke). */
export const GET = handler(async () => {
  const user = await requireUser();
  const links = await prisma.shareLink.findMany({
    where: { userId: user.id, isActive: true },
    orderBy: { createdAt: 'desc' },
    include: { examAttempt: { select: { score: true, certification: { select: { name: true } } } } },
  });
  return NextResponse.json({
    links: links.map((l) => ({
      token: l.token,
      type: l.type,
      url: shareUrl(l.token),
      views: l.views,
      createdAt: l.createdAt,
      label:
        l.type === 'PROGRESS'
          ? 'Progress profile'
          : `${l.examAttempt?.certification.name ?? 'Exam'} · ${Math.round(l.examAttempt?.score ?? 0)}%`,
    })),
  });
});

/** Create (or reuse) a public link for a result or for overall progress. */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const body = createSchema.parse(await req.json());

  if (body.type === 'EXAM_RESULT') {
    const attempt = await prisma.examAttempt.findUnique({
      where: { id: body.examAttemptId },
      select: { userId: true, completedAt: true },
    });
    if (!attempt || attempt.userId !== user.id) throw new ApiError(404, 'Exam attempt not found');
    if (!attempt.completedAt) throw new ApiError(409, 'Only completed exams can be shared');
  }

  const link = await getOrCreateShareLink(
    user.id,
    body.type === 'EXAM_RESULT' ? ShareType.EXAM_RESULT : ShareType.PROGRESS,
    body.type === 'EXAM_RESULT' ? body.examAttemptId : undefined
  );
  return NextResponse.json({ token: link.token, url: shareUrl(link.token), views: link.views });
});
