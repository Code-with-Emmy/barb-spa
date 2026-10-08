"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Pencil, Trash2, Upload } from 'lucide-react';

interface Barber {
  id: string;
  name: string;
  bio: string;
  specialties: string[];
  avatar_url: string;
  is_active: boolean;
}

export default function BarbersPage() {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBarber, setEditingBarber] = useState<Barber | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    specialties: '',
    avatar_url: '',
  });

  useEffect(() => {
    fetchBarbers();
  }, []);

  const fetchBarbers = async () => {
    const { data, error } = await supabase
      .from('barbers')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching barbers:', error);
    } else {
      setBarbers(data || []);
    }
    setLoading(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `barbers/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('barbers')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Error uploading file:', uploadError);
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('barbers')
      .getPublicUrl(filePath);

    setFormData({ ...formData, avatar_url: publicUrl });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const specialties = formData.specialties.split(',').map(s => s.trim());

    if (editingBarber) {
      const { error } = await supabase
        .from('barbers')
        .update({
          name: formData.name,
          bio: formData.bio,
          specialties,
          avatar_url: formData.avatar_url,
        })
        .eq('id', editingBarber.id);

      if (error) console.error('Error updating barber:', error);
    } else {
      const { error } = await supabase
        .from('barbers')
        .insert({
          name: formData.name,
          bio: formData.bio,
          specialties,
          avatar_url: formData.avatar_url,
        });

      if (error) console.error('Error creating barber:', error);
    }

    setShowModal(false);
    setEditingBarber(null);
    setFormData({ name: '', bio: '', specialties: '', avatar_url: '' });
    fetchBarbers();
  };

  const handleEdit = (barber: Barber) => {
    setEditingBarber(barber);
    setFormData({
      name: barber.name,
      bio: barber.bio,
      specialties: barber.specialties.join(', '),
      avatar_url: barber.avatar_url,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this barber?')) return;

    const { error } = await supabase
      .from('barbers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting barber:', error);
    } else {
      fetchBarbers();
    }
  };

  const toggleActive = async (barber: Barber) => {
    const { error } = await supabase
      .from('barbers')
      .update({ is_active: !barber.is_active })
      .eq('id', barber.id);

    if (error) {
      console.error('Error toggling barber status:', error);
    } else {
      fetchBarbers();
    }
  };

  if (loading) {
    return <div className="text-[#051A24]">Loading barbers...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="font-['PP_Mondwest'] text-4xl font-semibold text-[#051A24] mb-2">
            Barbers
          </h1>
          <p className="text-[#051A24]/70">Manage your barber team</p>
        </div>
        <button
          onClick={() => {
            setEditingBarber(null);
            setFormData({ name: '', bio: '', specialties: '', avatar_url: '' });
            setShowModal(true);
          }}
          className="bg-[#051A24] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#0D212C] transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Barber
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {barbers.map((barber) => (
          <div key={barber.id} className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-4">
                {barber.avatar_url ? (
                  <img
                    src={barber.avatar_url}
                    alt={barber.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#051A24]/10 flex items-center justify-center">
                    <span className="font-['PP_Mondwest'] text-2xl text-[#051A24]">
                      {barber.name.charAt(0)}
                    </span>
                  </div>
                )}
                <div>
                  <h3 className="font-semibold text-[#051A24]">{barber.name}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${barber.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                    {barber.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(barber)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Pencil className="w-4 h-4 text-[#051A24]" />
                </button>
                <button
                  onClick={() => handleDelete(barber.id)}
                  className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </div>
            <p className="text-[#051A24]/70 text-sm mb-3">{barber.bio}</p>
            <div className="flex flex-wrap gap-2">
              {barber.specialties.map((specialty, index) => (
                <span key={index} className="text-xs bg-[#051A24]/5 text-[#051A24] px-3 py-1 rounded-full">
                  {specialty}
                </span>
              ))}
            </div>
            <button
              onClick={() => toggleActive(barber)}
              className="mt-4 text-sm text-[#051A24] hover:text-[#0D212C] transition-colors"
            >
              {barber.is_active ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4">
            <h2 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-6">
              {editingBarber ? 'Edit Barber' : 'Add Barber'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#051A24] mb-2">
                  Photo
                </label>
                <div className="flex items-center gap-4">
                  {formData.avatar_url && (
                    <img
                      src={formData.avatar_url}
                      alt="Preview"
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  )}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Upload className="w-5 h-5 text-[#051A24]" />
                    <span className="text-sm text-[#051A24]">Upload photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUpload}
                      className="hidden"
                    />
                  </label>
                </div>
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
                  Bio
                </label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#051A24] mb-2">
                  Specialties (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.specialties}
                  onChange={(e) => setFormData({ ...formData, specialties: e.target.value })}
                  placeholder="Haircuts, Beards, Styling"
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
                  {editingBarber ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
