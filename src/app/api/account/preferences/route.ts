import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { notificationPreferencesSchema } from '@/lib/validation/customer';
import { updateNotificationPreferences } from '@/lib/services/customer-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'account:preferences', 20, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = notificationPreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid notification preferences.',
      400,
    );
  }

  try {
    const preferences = await updateNotificationPreferences(ctx.user.id, parsed.data);
    return NextResponse.json({ preferences }, { status: 200 });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to update preferences.',
      400,
    );
  }
}
