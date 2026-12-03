import { NextResponse } from 'next/server';
import { handler, requireUser } from '@/lib/api';
import { getTodayMissions } from '@/lib/discipline';

export const GET = handler(async () => {
  const user = await requireUser();
  const { checkIn, ...state } = await getTodayMissions(user.id);
  return NextResponse.json({ ...state, checkIn });
});
