import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from './auth';

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

/** Resolve the signed-in user or throw a 401. */
export async function requireUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new ApiError(401, 'Unauthorized');
  return session.user;
}

/**
 * Wrap a route handler with consistent JSON error handling:
 * zod -> 400, ApiError -> its status, anything else -> 500 (logged).
 */
export function handler<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: 'Invalid request', details: error.flatten() }, { status: 400 });
      }
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message, details: error.details }, { status: error.status });
      }
      console.error('[api]', error);
      return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
    }
  };
}
