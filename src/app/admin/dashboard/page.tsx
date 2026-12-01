"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface DashboardStats {
  totalAppointments: number;
  todayAppointments: number;
  totalBarbers: number;
  totalServices: number;
  revenue: number;
}

function StatCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
      <h3 className="text-[#051A24]/70 text-sm mb-2">{title}</h3>
      <p className="font-['PP_Mondwest'] text-3xl font-semibold text-[#051A24]">{value}</p>
      {subtitle && <p className="text-[#051A24]/50 text-xs mt-1">{subtitle}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    todayAppointments: 0,
    totalBarbers: 0,
    totalServices: 0,
    revenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const { count: totalAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true });
      
      const { count: todayAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('appointment_date', new Date().toISOString().split('T')[0]);
      
      const { count: totalBarbers } = await supabase
        .from('barbers')
        .select('*', { count: 'exact', head: true });
      
      const { count: totalServices } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true });

      // Calculate revenue from completed appointments
      const { data: appointments } = await supabase
        .from('appointments')
        .select('service_id')
        .eq('status', 'completed');

      let revenue = 0;
      if (appointments) {
        const serviceIds = appointments.map(a => a.service_id);
        const { data: services } = await supabase
          .from('services')
          .select('price')
          .in('id', serviceIds);
        if (services) {
          revenue = services.reduce((sum, s) => sum + Number(s.price), 0);
        }
      }

      setStats({
        totalAppointments: totalAppointments || 0,
        todayAppointments: todayAppointments || 0,
        totalBarbers: totalBarbers || 0,
        totalServices: totalServices || 0,
        revenue,
      });
      setLoading(false);
    };

    fetchStats();
  }, []);

  if (loading) {
    return <div className="text-[#051A24]">Loading dashboard...</div>;
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-['PP_Mondwest'] text-4xl font-semibold text-[#051A24] mb-2">
          Dashboard
        </h1>
        <p className="text-[#051A24]/70">Overview of your salon & spa</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Appointments"
          value={stats.totalAppointments}
          subtitle="All time"
        />
        <StatCard
          title="Today's Appointments"
          value={stats.todayAppointments}
          subtitle="Scheduled for today"
        />
        <StatCard
          title="Active Barbers"
          value={stats.totalBarbers}
          subtitle="On staff"
        />
        <StatCard
          title="Services Offered"
          value={stats.totalServices}
          subtitle="Available"
        />
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
        <h2 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-4">
          Total Revenue
        </h2>
        <p className="font-['PP_Mondwest'] text-4xl font-semibold text-[#051A24]">
          ${stats.revenue.toLocaleString()}
        </p>
        <p className="text-[#051A24]/50 text-sm mt-2">From completed appointments</p>
      </div>
    </div>
  );
}
