import Link from 'next/link';
import { requireUser } from '@/lib/auth-server';
import {
  getProviderWorkspaceForUser,
  mapWorkspaceToPublicPreview,
} from '@/lib/services/provider-service';
import { ProviderProfileView } from '@/components/discovery/ProviderProfileView';

export const dynamic = 'force-dynamic';

export default async function ProviderProfilePreviewPage() {
  const ctx = await requireUser('/provider/dashboard/preview');
  const workspace = await getProviderWorkspaceForUser(ctx.user.id);
  const preview = mapWorkspaceToPublicPreview(workspace);

  if (!preview) {
    return (
      <div className="discover-shell light min-h-screen bg-[var(--mainbg)] p-8 text-center text-[var(--fonts-100)]">
        <h1 className="text-2xl font-medium">No provider draft to preview yet</h1>
        <Link
          href="/provider/onboarding"
          className="mt-4 inline-flex rounded-full bg-[var(--btn-bg)] px-6 py-3 text-sm font-semibold text-[var(--btn-ink)] no-underline"
        >
          Start Onboarding
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="bg-[var(--btn-bg)] px-4 py-2.5 text-center text-xs font-medium text-[var(--btn-ink)]">
        Preview Mode — This is how customers will see your profile once approved.{' '}
        <Link href="/provider/dashboard" className="underline font-semibold">
          Back to Provider Dashboard
        </Link>
      </div>
      <ProviderProfileView provider={preview} />
    </div>
  );
}
