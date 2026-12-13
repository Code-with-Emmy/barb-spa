import { requireUser } from '@/lib/auth-server';
import { getCustomerAccountBundle } from '@/lib/services/customer-service';
import { CustomerAccountShell } from '@/components/account/CustomerAccountShell';

export const dynamic = 'force-dynamic';

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { user } = await requireUser('/account');
  const bundle = await getCustomerAccountBundle(user.id);
  const emailVerified = Boolean(user.email_confirmed_at);

  return (
    <CustomerAccountShell
      initialBundle={bundle}
      emailVerified={emailVerified}
      userEmail={user.email ?? ''}
      error={error}
    />
  );
}
