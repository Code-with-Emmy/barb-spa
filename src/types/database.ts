/**
 * Database types for the Phase 2 schema.
 *
 * In a connected environment these should be regenerated with:
 *
 *   npx supabase gen types typescript --project-id <project-ref> \
 *     --schema public > src/types/database.ts
 *
 * The file below is hand-maintained from `supabase/migrations` because this
 * workspace has no Supabase project access or CLI login (documented in
 * docs/DATABASE.md). Keep it in sync with migrations until generation is
 * enabled in CI.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AccountRole = 'customer' | 'staff' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'deleted';

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          role: AccountRole;
          status: AccountStatus;
          suspended_reason: string | null;
          phone: string | null;
          avatar_url: string | null;
          last_seen_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          role?: AccountRole;
          status?: AccountStatus;
          suspended_reason?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          last_seen_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string | null;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          last_seen_at?: string | null;
        };
        Relationships: [];
      };
      customer_profiles: {
        Row: {
          profile_id: string;
          default_address_id: string | null;
          marketing_opt_in: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          default_address_id?: string | null;
          marketing_opt_in?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          default_address_id?: string | null;
          marketing_opt_in?: boolean;
          notes?: string | null;
        };
        Relationships: [];
      };
      customer_addresses: {
        Row: {
          id: string;
          customer_id: string;
          label: string;
          address_line: string;
          area: string | null;
          city: string;
          state: string;
          country: string;
          latitude: number | null;
          longitude: number | null;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          label?: string;
          address_line: string;
          area?: string | null;
          city?: string;
          state?: string;
          country?: string;
          latitude?: number | null;
          longitude?: number | null;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          label?: string;
          address_line?: string;
          area?: string | null;
          city?: string;
          state?: string;
          country?: string;
          latitude?: number | null;
          longitude?: number | null;
          is_default?: boolean;
        };
        Relationships: [];
      };
      barbers: {
        Row: {
          id: string;
          profile_id: string | null;
          name: string;
          bio: string | null;
          specialties: string[] | null;
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          name: string;
          bio?: string | null;
          specialties?: string[] | null;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          profile_id?: string | null;
          name?: string;
          bio?: string | null;
          specialties?: string[] | null;
          avatar_url?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          category: 'haircut' | 'spa' | 'package' | null;
          price: number;
          duration: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          category?: 'haircut' | 'spa' | 'package' | null;
          price: number;
          duration: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          category?: 'haircut' | 'spa' | 'package' | null;
          price?: number;
          duration?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          customer_id: string | null;
          barber_id: string | null;
          service_id: string | null;
          appointment_date: string;
          appointment_time: string;
          status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id?: string | null;
          barber_id?: string | null;
          service_id?: string | null;
          appointment_date: string;
          appointment_time: string;
          status?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
          notes?: string | null;
        };
        Relationships: [];
      };
      barber_availability: {
        Row: {
          id: string;
          barber_id: string | null;
          day_of_week: number | null;
          start_time: string;
          end_time: string;
          is_available: boolean;
        };
        Insert: {
          id?: string;
          barber_id?: string | null;
          day_of_week?: number | null;
          start_time: string;
          end_time: string;
          is_available?: boolean;
        };
        Update: {
          barber_id?: string | null;
          day_of_week?: number | null;
          start_time?: string;
          end_time?: string;
          is_available?: boolean;
        };
        Relationships: [];
      };
      admin_activity_logs: {
        Row: {
          id: string;
          actor_profile_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_profile_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      admin_set_user_role: {
        Args: { target_profile_id: string; new_role: AccountRole };
        Returns: undefined;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_staff_or_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      current_user_role: {
        Args: Record<string, never>;
        Returns: string | null;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type CustomerProfile =
  Database['public']['Tables']['customer_profiles']['Row'];
export type CustomerAddress =
  Database['public']['Tables']['customer_addresses']['Row'];
