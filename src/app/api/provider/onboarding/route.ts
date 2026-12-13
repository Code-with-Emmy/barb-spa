import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { providerDraftSchema } from '@/lib/validation/provider';
import {
  computeProviderCompleteness,
  getProviderWorkspaceForUser,
  upsertProviderDraft,
} from '@/lib/services/provider-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'provider:onboarding:get', 60, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const workspace = await getProviderWorkspaceForUser(ctx.user.id);
  const completeness = computeProviderCompleteness(workspace);

  return NextResponse.json(
    { workspace, completeness },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'provider:onboarding:post', 30, 60_000);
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

  const parsed = providerDraftSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid onboarding details.',
      400,
    );
  }

  try {
    const provider = await upsertProviderDraft(ctx.user.id, parsed.data);
    return NextResponse.json(
      { provider },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to save provider draft.',
      400,
    );
  }
}
