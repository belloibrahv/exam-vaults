import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { ApiError, handler, requireUser } from '@/lib/api';

const planSchema = z.object({
  certificationId: z.string().min(1).nullable(),
  targetDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .nullable(),
  dailyMinutes: z.number().int().min(15).max(480),
  studyDays: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one study day').max(7),
  motivation: z.string().trim().max(500).nullable().optional(),
  pledge: z.boolean().optional(),
});

export const GET = handler(async () => {
  const user = await requireUser();
  const plan = await prisma.studyPlan.findUnique({ where: { userId: user.id } });
  return NextResponse.json({ plan });
});

/** Create or update the learner's commitment. Signing the pledge timestamps it once. */
export const PUT = handler(async (req: Request) => {
  const user = await requireUser();
  const data = planSchema.parse(await req.json());

  if (data.certificationId) {
    const cert = await prisma.certification.findUnique({ where: { id: data.certificationId }, select: { id: true } });
    if (!cert) throw new ApiError(400, 'Unknown certification');
  }
  const targetDate = data.targetDate ? new Date(data.targetDate) : null;
  if (targetDate && targetDate.getTime() < Date.now() - 24 * 3600 * 1000) {
    throw new ApiError(400, 'Target date must be in the future');
  }

  const existing = await prisma.studyPlan.findUnique({ where: { userId: user.id } });
  const fields = {
    certificationId: data.certificationId,
    targetDate,
    dailyMinutes: data.dailyMinutes,
    studyDays: Array.from(new Set(data.studyDays)).sort(),
    motivation: data.motivation ?? null,
    ...(data.pledge && !existing?.pledgedAt ? { pledgedAt: new Date() } : {}),
  };

  const plan = await prisma.studyPlan.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...fields },
    update: fields,
  });
  return NextResponse.json({ plan });
});
