"use client";

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';

interface Appointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notes: string;
  customer?: { full_name: string; email: string; phone: string };
  service?: { name: string; price: number; duration: number };
}

export default function StaffDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [barberId, setBarberId] = useState<string | null>(null);

  const fetchAppointments = useCallback(async (id: string) => {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        customer:profiles!appointments_customer_id_fkey (full_name, email, phone),
        service:services (name, price, duration)
      `)
      .eq('barber_id', id)
      .gte('appointment_date', new Date().toISOString().split('T')[0])
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true });
    
    if (error) {
      console.error('Error fetching appointments:', error);
    } else {
      setAppointments(data || []);
    }
  }, []);

  const fetchBarberId = useCallback(async () => {
    const { user } = await getCurrentUser();
    if (!user) return;

    const { data: barber } = await supabase
      .from('barbers')
      .select('id')
      .eq('profile_id', user.id)
      .single();

    if (barber) {
      setBarberId(barber.id);
      fetchAppointments(barber.id);
    }
    setLoading(false);
  }, [fetchAppointments]);

  const updateStatus = async (appointmentId: string, status: string) => {
    const { error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', appointmentId);

    if (error) {
      console.error('Error updating appointment:', error);
    } else if (barberId) {
      fetchAppointments(barberId);
    }
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      fetchBarberId();
    });
    return () => cancelAnimationFrame(frame);
  }, [fetchBarberId]);

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    confirmed: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  if (loading) {
    return <div className="text-[#051A24]">Loading appointments...</div>;
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-['PP_Mondwest'] text-4xl font-semibold text-[#051A24] mb-2">
          My Appointments
        </h1>
        <p className="text-[#051A24]/70">View and manage your upcoming appointments</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {appointments.map((appointment) => (
          <div key={appointment.id} className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm text-[#051A24]/50">
                  {new Date(appointment.appointment_date).toLocaleDateString('en-US', { 
                    weekday: 'short', 
                    month: 'short', 
                    day: 'numeric' 
                  })}
                </p>
                <p className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24]">
                  {appointment.appointment_time}
                </p>
              </div>
              <span className={`text-xs px-3 py-1 rounded-full ${statusColors[appointment.status]}`}>
                {appointment.status}
              </span>
            </div>

            <div className="space-y-3 mb-4">
              <div>
                <p className="text-xs text-[#051A24]/50">Customer</p>
                <p className="text-sm font-medium text-[#051A24]">{appointment.customer?.full_name}</p>
                <p className="text-xs text-[#051A24]/50">{appointment.customer?.email}</p>
                <p className="text-xs text-[#051A24]/50">{appointment.customer?.phone}</p>
              </div>
              <div>
                <p className="text-xs text-[#051A24]/50">Service</p>
                <p className="text-sm font-medium text-[#051A24]">{appointment.service?.name}</p>
                <p className="text-xs text-[#051A24]/50">{appointment.service?.duration} min • ${appointment.service?.price}</p>
              </div>
              {appointment.notes && (
                <div>
                  <p className="text-xs text-[#051A24]/50">Notes</p>
                  <p className="text-sm text-[#051A24]">{appointment.notes}</p>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              {appointment.status === 'pending' && (
                <>
                  <button
                    onClick={() => updateStatus(appointment.id, 'confirmed')}
                    className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => updateStatus(appointment.id, 'completed')}
                    className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors"
                  >
                    Complete
                  </button>
                </>
              )}
              {appointment.status === 'confirmed' && (
                <button
                  onClick={() => updateStatus(appointment.id, 'completed')}
                  className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors"
                >
                  Complete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {appointments.length === 0 && (
        <div className="text-center py-12 text-[#051A24]/50">
          No upcoming appointments
        </div>
      )}
    </div>
  );
}
