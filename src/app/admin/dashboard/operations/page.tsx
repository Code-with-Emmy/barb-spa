import { requireRole } from '@/lib/auth-server';
import { getAdminOperationsBundle } from '@/lib/services/admin-service';
import { AdminOperationsConsole } from '@/components/admin/AdminOperationsConsole';

export const dynamic = 'force-dynamic';

export default async function AdminOperationsPage() {
  await requireRole(['admin'], '/admin/dashboard/operations');
  const bundle = await getAdminOperationsBundle();

  return <AdminOperationsConsole initialBundle={bundle} />;
}
