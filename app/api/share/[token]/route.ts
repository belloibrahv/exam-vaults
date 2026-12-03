import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiError, handler, requireUser } from '@/lib/api';

/** Revoke a share link. The public page stops working immediately. */
export const DELETE = handler(async (_req: Request, { params }: { params: { token: string } }) => {
  const user = await requireUser();
  const link = await prisma.shareLink.findUnique({ where: { token: params.token } });
  if (!link || link.userId !== user.id) throw new ApiError(404, 'Share link not found');
  await prisma.shareLink.update({ where: { id: link.id }, data: { isActive: false } });
  return NextResponse.json({ success: true });
});
