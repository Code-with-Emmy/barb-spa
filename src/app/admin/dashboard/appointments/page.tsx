"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Pencil, Trash2, Filter } from 'lucide-react';

interface Appointment {
  id: string;
  customer_id: string;
  barber_id: string;
  service_id: string;
  appointment_date: string;
  appointment_time: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notes: string;
  customer?: { full_name: string; email: string };
  barber?: { name: string };
  service?: { name: string; price: number };
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [formData, setFormData] = useState({
    status: 'pending' as 'pending' | 'confirmed' | 'completed' | 'cancelled',
    notes: '',
  });

  useEffect(() => {
    fetchAppointments();
  }, []);

  async function fetchAppointments() {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        customer:profiles!appointments_customer_id_fkey (full_name, email),
        barber:barbers (name),
        service:services (name, price)
      `)
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: false });
    
    if (error) {
      console.error('Error fetching appointments:', error);
    } else {
      setAppointments(data || []);
    }
    setLoading(false);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingAppointment) {
      const { error } = await supabase
        .from('appointments')
        .update({
          status: formData.status,
          notes: formData.notes,
        })
        .eq('id', editingAppointment.id);

      if (error) console.error('Error updating appointment:', error);
    }

    setShowModal(false);
    setEditingAppointment(null);
    setFormData({ status: 'pending', notes: '' });
    fetchAppointments();
  };

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setFormData({
      status: appointment.status,
      notes: appointment.notes || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this appointment?')) return;

    const { error } = await supabase
      .from('appointments')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting appointment:', error);
    } else {
      fetchAppointments();
    }
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    confirmed: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  const filteredAppointments = filterStatus === 'all' 
    ? appointments 
    : appointments.filter(a => a.status === filterStatus);

  if (loading) {
    return <div className="text-[#051A24]">Loading appointments...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="font-['PP_Mondwest'] text-4xl font-semibold text-[#051A24] mb-2">
            Appointments
          </h1>
          <p className="text-[#051A24]/70">Manage all appointments</p>
        </div>
        <div className="flex items-center gap-3">
          <Filter className="w-5 h-5 text-[#051A24]" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.08)] overflow-hidden">
        <table className="w-full">
          <thead className="bg-[#051A24]/5">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-semibold text-[#051A24]">Date & Time</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-[#051A24]">Customer</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-[#051A24]">Barber</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-[#051A24]">Service</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-[#051A24]">Status</th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-[#051A24]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAppointments.map((appointment) => (
              <tr key={appointment.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-[#051A24]">
                    {new Date(appointment.appointment_date).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-[#051A24]/50">{appointment.appointment_time}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-[#051A24]">{appointment.customer?.full_name}</div>
                  <div className="text-xs text-[#051A24]/50">{appointment.customer?.email}</div>
                </td>
                <td className="px-6 py-4 text-sm text-[#051A24]">{appointment.barber?.name}</td>
                <td className="px-6 py-4">
                  <div className="text-sm text-[#051A24]">{appointment.service?.name}</div>
                  <div className="text-xs text-[#051A24]/50">${appointment.service?.price}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-3 py-1 rounded-full ${statusColors[appointment.status]}`}>
                    {appointment.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(appointment)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Pencil className="w-4 h-4 text-[#051A24]" />
                    </button>
                    <button
                      onClick={() => handleDelete(appointment.id)}
                      className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredAppointments.length === 0 && (
          <div className="text-center py-12 text-[#051A24]/50">
            No appointments found
          </div>
        )}
      </div>

      {showModal && editingAppointment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
            <h2 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-6">
              Update Appointment
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#051A24] mb-2">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as Appointment['status'] })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#051A24] mb-2">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#051A24] text-white px-4 py-3 rounded-lg hover:bg-[#0D212C] transition-colors"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
