import { requireUser } from '@/lib/auth-server';
import {
  computeProviderCompleteness,
  getProviderWorkspaceForUser,
} from '@/lib/services/provider-service';
import { ProviderDashboardShell } from '@/components/provider/ProviderDashboardShell';

export const dynamic = 'force-dynamic';

export default async function ProviderDashboardPage() {
  const ctx = await requireUser('/provider/dashboard');
  const workspace = await getProviderWorkspaceForUser(ctx.user.id);
  const completeness = computeProviderCompleteness(workspace);

  return (
    <ProviderDashboardShell
      initialWorkspace={workspace}
      completeness={completeness}
      userEmail={ctx.user.email ?? 'provider'}
    />
  );
}
