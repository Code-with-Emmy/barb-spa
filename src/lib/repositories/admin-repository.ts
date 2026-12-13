import 'server-only';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { nairaToKobo } from '@/lib/format/currency';
import type { Database } from '@/types/database';

export type AdminOperationsBundle = {
  configured: boolean;
  metrics: {
    totalProviders: number;
    pendingReviews: number;
    openDisputes: number;
    confirmedBookings: number;
    grossVolumeKobo: number;
    commissionEarnedKobo: number;
    activeCommissionBps: number;
  };
  providers: Database['public']['Tables']['providers']['Row'][];
  verifications: Database['public']['Tables']['provider_verifications']['Row'][];
  users: Database['public']['Tables']['profiles']['Row'][];
  disputes: Database['public']['Tables']['disputes']['Row'][];
  pendingPortfolio: Database['public']['Tables']['portfolio_media']['Row'][];
  auditLogs: Database['public']['Tables']['admin_activity_logs']['Row'][];
};

export async function getAdminOperationsBundle(): Promise<AdminOperationsBundle> {
  if (!isSupabaseConfigured) {
    return {
      configured: false,
      metrics: {
        totalProviders: 0,
        pendingReviews: 0,
        openDisputes: 0,
        confirmedBookings: 0,
        grossVolumeKobo: 0,
        commissionEarnedKobo: 0,
        activeCommissionBps: 1000,
      },
      providers: [],
      verifications: [],
      users: [],
      disputes: [],
      pendingPortfolio: [],
      auditLogs: [],
    };
  }

  const supabase = await createServerSupabaseClient();
  const [
    providersRes,
    verificationsRes,
    usersRes,
    disputesRes,
    portfolioRes,
    bookingsRes,
    paymentsRes,
    feeRuleRes,
    auditRes,
  ] = await Promise.all([
    supabase
      .from('providers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('provider_verifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('disputes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('portfolio_media')
      .select('*')
      .eq('moderation_status', 'pending')
      .order('created_at', { ascending: false })
      .limit(40),
    supabase
      .from('bookings')
      .select('id, status')
      .in('status', ['confirmed', 'completed']),
    supabase
      .from('payments')
      .select('amount_kobo, platform_fee_kobo, status')
      .eq('status', 'succeeded'),
    supabase
      .from('platform_fee_rules')
      .select('commission_bps')
      .eq('is_active', true)
      .order('effective_from', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('admin_activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const providers = providersRes.data ?? [];
  const disputes = disputesRes.data ?? [];
  const payments = paymentsRes.data ?? [];

  const grossVolumeKobo = payments.reduce(
    (sum, p) => sum + Number(p.amount_kobo),
    0,
  );
  const commissionEarnedKobo = payments.reduce(
    (sum, p) => sum + Number(p.platform_fee_kobo),
    0,
  );

  return {
    configured: true,
    metrics: {
      totalProviders: providers.length,
      pendingReviews: providers.filter((p) =>
        ['submitted', 'under_review'].includes(p.status),
      ).length,
      openDisputes: disputes.filter((d) =>
        ['open', 'under_review'].includes(d.status),
      ).length,
      confirmedBookings: bookingsRes.data?.length ?? 0,
      grossVolumeKobo,
      commissionEarnedKobo,
      activeCommissionBps: feeRuleRes.data?.commission_bps ?? 1000,
    },
    providers,
    verifications: verificationsRes.data ?? [],
    users: usersRes.data ?? [],
    disputes,
    pendingPortfolio: portfolioRes.data ?? [],
    auditLogs: auditRes.data ?? [],
  };
}

export async function adminReviewVerification(input: {
  verificationId: string;
  decision: 'approved' | 'rejected';
  reason?: string | null;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('admin_review_verification', {
    p_verification_id: input.verificationId,
    p_decision: input.decision,
    p_reason: input.reason ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminReviewProvider(input: {
  providerId: string;
  decision: 'approved' | 'changes_requested' | 'rejected' | 'suspended';
  reason?: string | null;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('admin_review_provider', {
    p_provider_id: input.providerId,
    p_decision: input.decision,
    p_reason: input.reason ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminSetAccountStatus(input: {
  profileId: string;
  status: 'active' | 'suspended';
  reason: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('admin_set_account_status', {
    p_profile_id: input.profileId,
    p_status: input.status,
    p_reason: input.reason,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminModeratePortfolio(input: {
  mediaId: string;
  status: 'approved' | 'rejected';
  reason?: string | null;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('admin_moderate_portfolio', {
    p_media_id: input.mediaId,
    p_status: input.status,
    p_reason: input.reason ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminUpdateCommissionRule(input: {
  commissionBps: number;
  fixedFeeNgn: number;
  name: string;
  reason: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('admin_update_commission_rule', {
    p_commission_bps: input.commissionBps,
    p_fixed_fee_kobo: nairaToKobo(input.fixedFeeNgn),
    p_name: input.name,
    p_reason: input.reason,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminResolveDispute(input: {
  disputeId: string;
  status: 'under_review' | 'resolved_customer_refund' | 'resolved_provider_favour' | 'closed';
  resolutionNotes: string;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('admin_resolve_dispute', {
    p_dispute_id: input.disputeId,
    p_status: input.status,
    p_resolution_notes: input.resolutionNotes,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminCreatePayout(input: {
  providerId: string;
  bankAccountId?: string | null;
  amountNgn: number;
  notes?: string | null;
  actorId: string;
}) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }
  const admin = createAdminSupabaseClient();
  const reference = `BSPAYOUT-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const amountKobo = nairaToKobo(input.amountNgn);

  const { data: payout, error } = await admin
    .from('payouts')
    .insert({
      provider_id: input.providerId,
      bank_account_id: input.bankAccountId ?? null,
      amount_kobo: amountKobo,
      currency: 'NGN',
      status: 'pending',
      reference,
      initiated_by: input.actorId,
      notes: input.notes ?? null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);

  await admin.from('admin_activity_logs').insert({
    actor_profile_id: input.actorId,
    action: 'create_payout',
    entity_type: 'payouts',
    entity_id: payout.id,
    metadata: {
      provider_id: input.providerId,
      amount_kobo: amountKobo,
      reference,
    },
  });

  return payout;
}
