import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { adminCommissionRuleSchema } from '@/lib/validation/admin';
import { adminUpdateCommissionRule } from '@/lib/services/admin-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'admin:commissions', 10, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user || ctx.profile?.role !== 'admin') {
    return jsonError('Administrator privileges required.', 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = adminCommissionRuleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid commission rule.', 400);
  }

  try {
    const rule = await adminUpdateCommissionRule(parsed.data);
    return NextResponse.json({ rule }, { status: 200 });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to update commission rule.',
      400,
    );
  }
}
