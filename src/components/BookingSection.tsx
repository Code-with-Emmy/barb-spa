"use client";

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useInViewAnimation } from '@/hooks/useInViewAnimation';
import { Button } from './Button';
import { Calendar, Clock, User, Scissors } from 'lucide-react';
import { addDays, format } from 'date-fns';

interface Barber {
  id: string;
  name: string;
  bio: string;
  avatar_url: string;
  specialties: string[];
}

interface Service {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  duration: number;
}

export const BookingSection: React.FC = () => {
  const { ref, isInView } = useInViewAnimation();
  
  const [step, setStep] = useState(1);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedBarber, setSelectedBarber] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00'
  ];

  const next7Days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  useEffect(() => {
    fetchBarbers();
    fetchServices();
  }, []);

  const fetchBarbers = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('barbers')
      .select('*')
      .eq('is_active', true);
    
    if (error) {
      console.error('Error fetching barbers:', error);
    } else {
      setBarbers(data || []);
    }
  };

  const fetchServices = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('is_active', true);
    
    if (error) {
      console.error('Error fetching services:', error);
    } else {
      setServices(data || []);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!selectedBarber || !selectedService || !selectedDate || !selectedTime) {
      alert('Please fill in all required fields');
      setLoading(false);
      return;
    }

    if (!supabase) {
      alert('Booking service is not available. Please configure Supabase.');
      setLoading(false);
      return;
    }

    const { error } = await supabase
      .from('appointments')
      .insert({
        barber_id: selectedBarber,
        service_id: selectedService,
        appointment_date: selectedDate,
        appointment_time: selectedTime,
        status: 'pending',
      });

    if (error) {
      console.error('Error creating appointment:', error);
      alert('Failed to create appointment. Please try again.');
    } else {
      alert('Appointment booked successfully!');
      setStep(1);
      setSelectedBarber(null);
      setSelectedService(null);
      setSelectedDate(null);
      setSelectedTime(null);
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
    }

    setLoading(false);
  };

  const selectedServiceData = services.find(s => s.id === selectedService);
  const selectedBarberData = barbers.find(b => b.id === selectedBarber);

  return (
    <section id="booking" ref={ref} className="py-20 px-6 max-w-4xl mx-auto">
      <div className={`${isInView ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.1s' }}>
        <h2 className="font-['PP_Mondwest'] text-[40px] md:text-[48px] font-semibold text-[#051A24] mb-4 text-center">
          Book Your Appointment
        </h2>
        <p className="text-[#051A24]/70 text-center mb-12">
          Select your preferred barber, service, and time
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex justify-center gap-2 mb-12">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`w-3 h-3 rounded-full ${
              step >= s ? 'bg-[#051A24]' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>

      {/* Step 1: Select Barber */}
      {step === 1 && (
        <div className={`${isInView ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
          <h3 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-6 flex items-center gap-2">
            <User className="w-6 h-6" />
            Choose Your Barber
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {barbers.map((barber) => (
              <div
                key={barber.id}
                onClick={() => setSelectedBarber(barber.id)}
                className={`bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)] cursor-pointer transition-all ${
                  selectedBarber === barber.id ? 'ring-2 ring-[#051A24]' : 'hover:shadow-lg'
                }`}
              >
                <div className="flex items-center gap-4 mb-4">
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
                    <h4 className="font-semibold text-[#051A24]">{barber.name}</h4>
                    <p className="text-sm text-[#051A24]/50">{barber.bio}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {barber.specialties.map((specialty, index) => (
                    <span key={index} className="text-xs bg-[#051A24]/5 text-[#051A24] px-3 py-1 rounded-full">
                      {specialty}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-6">
            <Button onClick={() => setStep(2)} disabled={!selectedBarber}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Select Service */}
      {step === 2 && (
        <div className={`${isInView ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
          <h3 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-6 flex items-center gap-2">
            <Scissors className="w-6 h-6" />
            Choose Your Service
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((service) => (
              <div
                key={service.id}
                onClick={() => setSelectedService(service.id)}
                className={`bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)] cursor-pointer transition-all ${
                  selectedService === service.id ? 'ring-2 ring-[#051A24]' : 'hover:shadow-lg'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-semibold text-[#051A24]">{service.name}</h4>
                    <p className="text-sm text-[#051A24]/50">{service.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24]">
                      ${service.price}
                    </p>
                    <p className="text-xs text-[#051A24]/50">{service.duration} min</p>
                  </div>
                </div>
                <span className="text-xs bg-[#051A24]/5 text-[#051A24] px-3 py-1 rounded-full">
                  {service.category}
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-6">
            <Button variant="secondary" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button onClick={() => setStep(3)} disabled={!selectedService}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Select Date & Time */}
      {step === 3 && (
        <div className={`${isInView ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
          <h3 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-6 flex items-center gap-2">
            <Calendar className="w-6 h-6" />
            Choose Date & Time
          </h3>
          
          <div className="mb-8">
            <h4 className="text-sm font-medium text-[#051A24] mb-4">Select Date</h4>
            <div className="grid grid-cols-4 md:grid-cols-7 gap-3">
              {next7Days.map((date) => (
                <button
                  key={date.toISOString()}
                  onClick={() => setSelectedDate(date.toISOString().split('T')[0])}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    selectedDate === date.toISOString().split('T')[0]
                      ? 'border-[#051A24] bg-[#051A24]/5'
                      : 'border-gray-200 hover:border-[#051A24]/50'
                  }`}
                >
                  <div className="text-xs text-[#051A24]/50 mb-1">
                    {format(date, 'EEE')}
                  </div>
                  <div className="font-semibold text-[#051A24]">
                    {format(date, 'MMM d')}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-8">
            <h4 className="text-sm font-medium text-[#051A24] mb-4">Select Time</h4>
            <div className="grid grid-cols-4 md:grid-cols-7 gap-3">
              {timeSlots.map((time) => (
                <button
                  key={time}
                  onClick={() => setSelectedTime(time)}
                  className={`p-3 rounded-xl border-2 transition-all ${
                    selectedTime === time
                      ? 'border-[#051A24] bg-[#051A24]/5'
                      : 'border-gray-200 hover:border-[#051A24]/50'
                  }`}
                >
                  <div className="font-medium text-[#051A24]">{time}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <Button variant="secondary" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button onClick={() => setStep(4)} disabled={!selectedDate || !selectedTime}>
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Confirm & Book */}
      {step === 4 && (
        <div className={`${isInView ? 'animate-fade-in-up' : 'opacity-0'}`} style={{ animationDelay: '0.2s' }}>
          <h3 className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24] mb-6 flex items-center gap-2">
            <Clock className="w-6 h-6" />
            Confirm Your Booking
          </h3>

          <div className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)] mb-6">
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-[#051A24]/70">Barber</span>
                <span className="font-medium text-[#051A24]">{selectedBarberData?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#051A24]/70">Service</span>
                <span className="font-medium text-[#051A24]">{selectedServiceData?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#051A24]/70">Date</span>
                <span className="font-medium text-[#051A24]">
                  {selectedDate && format(new Date(selectedDate), 'MMM d, yyyy')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#051A24]/70">Time</span>
                <span className="font-medium text-[#051A24]">{selectedTime}</span>
              </div>
              <div className="flex justify-between pt-4 border-t">
                <span className="font-semibold text-[#051A24]">Total</span>
                <span className="font-['PP_Mondwest'] text-2xl font-semibold text-[#051A24]">
                  ${selectedServiceData?.price}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-[#051A24] mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#051A24] mb-2">
                Email
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#051A24] mb-2">
                Phone
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#051A24] focus:border-transparent"
              />
            </div>
          </form>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setStep(3)}>
              Back
            </Button>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#051A24] text-white rounded-full px-7 py-3 font-medium transition-all shadow-[0_1px_2px_0_rgba(5,26,36,0.1),0_4px_4px_0_rgba(5,26,36,0.09),0_9px_6px_0_rgba(5,26,36,0.05),0_17px_7px_0_rgba(5,26,36,0.01),0_26px_7px_0_rgba(5,26,36,0),inset_0_2px_8px_0_rgba(255,255,255,0.5)] hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
