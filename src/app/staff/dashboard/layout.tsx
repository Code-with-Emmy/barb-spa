import { Calendar } from 'lucide-react';
import Link from 'next/link';
import { requireRole } from '@/lib/auth-server';
import { SignOutButton } from '@/components/auth/SignOutButton';

export const dynamic = 'force-dynamic';

export default async function StaffDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Authoritative server-side guard; provider-grade roles only.
  await requireRole(['staff', 'admin'], '/staff/dashboard');

  return (
    <div className="min-h-screen bg-white">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#051A24] text-white p-6">
        <div className="mb-8">
          <h1 className="font-['PP_Mondwest'] text-2xl font-semibold mb-1">
            Salon & Spa
          </h1>
          <p className="text-[#E0EBF0] text-sm">Staff Portal</p>
        </div>

        <nav className="space-y-2">
          <Link
            href="/staff/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
          >
            <Calendar className="w-5 h-5" />
            My Appointments
          </Link>
        </nav>

        <SignOutButton className="absolute bottom-6 left-6 right-6 flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors disabled:opacity-60" />
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">{children}</main>
    </div>
  );
}
