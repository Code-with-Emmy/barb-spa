import { requireUser } from '@/lib/auth-server';
import {
  listMarketplaceAreas,
  listServiceCategories,
} from '@/lib/services/discovery-service';
import {
  computeProviderCompleteness,
  getProviderWorkspaceForUser,
} from '@/lib/services/provider-service';
import { ProviderOnboardingWizard } from '@/components/provider/ProviderOnboardingWizard';

export const dynamic = 'force-dynamic';

export default async function ProviderOnboardingPage() {
  const ctx = await requireUser('/provider/onboarding');
  const [workspace, categories, areas] = await Promise.all([
    getProviderWorkspaceForUser(ctx.user.id),
    listServiceCategories(),
    listMarketplaceAreas(),
  ]);

  const completeness = computeProviderCompleteness(workspace);

  return (
    <ProviderOnboardingWizard
      initialWorkspace={workspace}
      initialCompleteness={completeness}
      categories={categories}
      areas={areas}
    />
  );
}
