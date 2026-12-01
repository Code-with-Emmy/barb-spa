"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Pencil, Trash2 } from 'lucide-react';

interface Service {
  id: string;
  name: string;
  description: string;
  category: 'haircut' | 'spa' | 'package';
  price: number;
  duration: number;
  is_active: boolean;
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'haircut' as 'haircut' | 'spa' | 'package',
    price: '',
    duration: '',
  });

  useEffect(() => {
    fetchServices();
  }, []);

  async function fetchServices() {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('category', { ascending: true });
    
    if (error) {
      console.error('Error fetching services:', error);
    } else {
      setServices(data || []);
    }
    setLoading(false);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingService) {
      const { error } = await supabase
        .from('services')
        .update({
          name: formData.name,
          description: formData.description,
          category: formData.category,
          price: parseFloat(formData.price),
          duration: parseInt(formData.duration),
        })
        .eq('id', editingService.id);

      if (error) console.error('Error updating service:', error);
    } else {
      const { error } = await supabase
        .from('services')
        .insert({
          name: formData.name,
          description: formData.description,
          category: formData.category,
          price: parseFloat(formData.price),
          duration: parseInt(formData.duration),
        });

      if (error) console.error('Error creating service:', error);
    }

    setShowModal(false);
    setEditingService(null);
    setFormData({ name: '', description: '', category: 'haircut', price: '', duration: '' });
    fetchServices();
  };

  const handleEdit = (service: Service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      description: service.description,
      category: service.category,
      price: service.price.toString(),
      duration: service.duration.toString(),
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this service?')) return;

    const { error } = await supabase
      .from('services')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting service:', error);
    } else {
      fetchServices();
    }
  };

  const toggleActive = async (service: Service) => {
    const { error } = await supabase
      .from('services')
      .update({ is_active: !service.is_active })
      .eq('id', service.id);

    if (error) {
      console.error('Error toggling service status:', error);
    } else {
      fetchServices();
    }
  };

  const categoryColors = {
    haircut: 'bg-blue-100 text-blue-700',
    spa: 'bg-purple-100 text-purple-700',
    package: 'bg-green-100 text-green-700',
  };

  if (loading) {
    return <div className="text-[#051A24]">Loading services...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="font-['PP_Mondwest'] text-4xl font-semibold text-[#051A24] mb-2">
            Services
          </h1>
          <p className="text-[#051A24]/70">Manage your salon services</p>
        </div>
        <button
          onClick={() => {
            setEditingService(null);
            setFormData({ name: '', description: '', category: 'haircut', price: '', duration: '' });
            setShowModal(true);
          }}
          className="bg-[#051A24] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#0D212C] transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Service
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service) => (
          <div key={service.id} className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
            <div className="flex items-start justify-between mb-4">
              <span className={`text-xs px-3 py-1 rounded-full ${categoryColors[service.category]}`}>
                {service.category}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(service)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Pencil className="w-4 h-4 text-[#051A24]" />
                </button>
                <button
                  onClick={() => handleDelete(service.id)}
                  className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </div>
            <h3 className="font-semibold text-[#051A24] text-lg mb-2">{service.name}</h3>
            <p className="text-[#051A24]/70 text-sm mb-4">{service.description}</p>
            <div className="flex justify-between items-center">
              <div>
                <p className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24]">
                  ${service.price}
                </p>
                <p className="text-[#051A24]/50 text-xs">{service.duration} min</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${service.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                {service.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <button
              onClick={() => toggleActive(service)}
              className="mt-4 text-sm text-[#051A24] hover:text-[#0D212C] transition-colors"
            >
              {service.is_active ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
            <h2 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-6">
              {editingService ? 'Edit Service' : 'Add Service'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#051A24] mb-2">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as Service['category'] })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                >
                  <option value="haircut">Haircut</option>
                  <option value="spa">Spa</option>
                  <option value="package">Package</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#051A24] mb-2">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#051A24] mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#051A24] mb-2">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#051A24] mb-2">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                  />
                </div>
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
                  {editingService ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
