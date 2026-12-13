import 'server-only';

import {
  addProviderAvailabilityException,
  addProviderLocation,
  addProviderPortfolioMedia,
  addProviderServiceArea,
  createProviderVerificationRecord,
  deleteProviderService,
  getProviderWorkspaceForUser,
  mapWorkspaceToPublicPreview,
  replaceProviderAvailabilityRules,
  submitProviderWorkspace,
  upsertProviderDraft,
  upsertProviderService,
  type ProviderWorkspace,
} from '@/lib/repositories/provider-repository';

export type ProviderCompleteness = {
  scorePercent: number;
  readyToSubmit: boolean;
  missingItems: string[];
  checks: {
    hasProfileBasics: boolean;
    hasLocationOrArea: boolean;
    hasActiveService: boolean;
    hasAvailability: boolean;
    hasVerificationDoc: boolean;
  };
};

export function computeProviderCompleteness(
  workspace: ProviderWorkspace,
): ProviderCompleteness {
  const hasProfileBasics = Boolean(
    workspace.provider?.display_name &&
      workspace.provider?.slug &&
      workspace.provider?.bio,
  );
  const hasLocationOrArea =
    workspace.locations.some((l) => l.is_active) ||
    workspace.serviceAreas.some((a) => a.is_active);
  const hasActiveService = workspace.services.some(
    (s) =>
      s.is_active &&
      ((s.is_in_store && (s.in_store_price_kobo ?? 0) > 0) ||
        (s.is_at_home && (s.at_home_price_kobo ?? 0) > 0)),
  );
  const hasAvailability = workspace.availabilityRules.some((r) => r.is_available);
  const hasVerificationDoc = workspace.verifications.length > 0;

  const missingItems: string[] = [];
  if (!hasProfileBasics) missingItems.push('Complete profile name, URL slug, and bio');
  if (!hasLocationOrArea) missingItems.push('Add a studio location or home-service area');
  if (!hasActiveService) missingItems.push('Add at least one service with NGN pricing');
  if (!hasAvailability) missingItems.push('Configure weekly availability hours');
  if (!hasVerificationDoc) missingItems.push('Submit an identity or business verification document');

  const completed = [
    hasProfileBasics,
    hasLocationOrArea,
    hasActiveService,
    hasAvailability,
    hasVerificationDoc,
  ].filter(Boolean).length;

  return {
    scorePercent: Math.round((completed / 5) * 100),
    readyToSubmit: missingItems.length === 0,
    missingItems,
    checks: {
      hasProfileBasics,
      hasLocationOrArea,
      hasActiveService,
      hasAvailability,
      hasVerificationDoc,
    },
  };
}

export async function submitProviderForReviewWithValidation(
  profileId: string,
  providerId: string,
) {
  const workspace = await getProviderWorkspaceForUser(profileId);
  if (!workspace.provider || workspace.provider.id !== providerId) {
    throw new Error('Provider workspace not found.');
  }

  const completeness = computeProviderCompleteness(workspace);
  if (!completeness.readyToSubmit) {
    throw new Error(
      `Complete required items before submitting: ${completeness.missingItems.join('; ')}`,
    );
  }

  return submitProviderWorkspace(profileId, providerId);
}

export {
  getProviderWorkspaceForUser,
  upsertProviderDraft,
  addProviderLocation,
  addProviderServiceArea,
  upsertProviderService,
  deleteProviderService,
  replaceProviderAvailabilityRules,
  addProviderAvailabilityException,
  createProviderVerificationRecord,
  addProviderPortfolioMedia,
  mapWorkspaceToPublicPreview,
};
