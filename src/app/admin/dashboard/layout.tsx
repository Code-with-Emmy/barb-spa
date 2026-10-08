"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut, isAdmin } from '@/lib/auth';
import { LayoutDashboard, Scissors, Calendar, Users, Settings, LogOut } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const adminCheck = await isAdmin();
      if (!adminCheck) {
        router.push('/auth/login');
      } else {
        setIsAuthorized(true);
      }
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  const handleSignOut = async () => {
    await signOut();
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-[#051A24]">Loading...</div>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#051A24] text-white p-6">
        <div className="mb-8">
          <h1 className="font-['PP_Mondwest'] text-2xl font-semibold mb-1">
            Salon & Spa
          </h1>
          <p className="text-[#E0EBF0] text-sm">Admin Dashboard</p>
        </div>

        <nav className="space-y-2">
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
          >
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </Link>
          <Link
            href="/admin/dashboard/barbers"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
          >
            <Users className="w-5 h-5" />
            Barbers
          </Link>
          <Link
            href="/admin/dashboard/services"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
          >
            <Scissors className="w-5 h-5" />
            Services
          </Link>
          <Link
            href="/admin/dashboard/appointments"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
          >
            <Calendar className="w-5 h-5" />
            Appointments
          </Link>
          <Link
            href="/admin/dashboard/settings"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
          >
            <Settings className="w-5 h-5" />
            Settings
          </Link>
        </nav>

        <button
          onClick={handleSignOut}
          className="absolute bottom-6 left-6 right-6 flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {children}
      </main>
    </div>
  );
}
