/**
 * Database types for the Phase 2 + Phase 3 schema.
 *
 * In a connected environment these should be regenerated with:
 *
 *   npx supabase gen types typescript --project-id <project-ref> \
 *     --schema public > src/types/database.ts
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

export type ProviderType = 'independent' | 'business';
export type ProviderStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'suspended';
export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'expired';
export type ProviderMemberRole = 'owner' | 'manager' | 'staff';
export type DepositType = 'none' | 'fixed' | 'percentage';
export type BookingMode = 'instant' | 'approval';
export type ModerationStatus = 'pending' | 'approved' | 'rejected';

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
          sms_opt_in: boolean;
          whatsapp_opt_in: boolean;
          reminder_hours_before: number;
          data_export_requested_at: string | null;
          deletion_requested_at: string | null;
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
          sms_opt_in?: boolean;
          whatsapp_opt_in?: boolean;
          reminder_hours_before?: number;
          data_export_requested_at?: string | null;
          deletion_requested_at?: string | null;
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
      marketplace_areas: {
        Row: {
          id: string;
          city: string;
          area: string;
          slug: string;
          state: string;
          country: string;
          latitude: number | null;
          longitude: number | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          city: string;
          area: string;
          slug: string;
          state: string;
          country?: string;
          latitude?: number | null;
          longitude?: number | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          city?: string;
          area?: string;
          slug?: string;
          state?: string;
          country?: string;
          latitude?: number | null;
          longitude?: number | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      service_categories: {
        Row: {
          id: string;
          parent_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          icon: string | null;
          image_url: string | null;
          sort_order: number;
          is_active: boolean;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
          icon?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Update: {
          parent_id?: string | null;
          name?: string;
          slug?: string;
          description?: string | null;
          icon?: string | null;
          image_url?: string | null;
          sort_order?: number;
          is_active?: boolean;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Relationships: [];
      };
      providers: {
        Row: {
          id: string;
          owner_profile_id: string;
          provider_type: ProviderType;
          display_name: string;
          legal_name: string | null;
          slug: string;
          bio: string | null;
          status: ProviderStatus;
          verification_status: VerificationStatus;
          rating_avg: number;
          rating_count: number;
          completed_bookings_count: number;
          response_time_minutes: number | null;
          instant_book_enabled: boolean;
          at_home_enabled: boolean;
          profile_image_url: string | null;
          cover_image_url: string | null;
          languages: string[];
          amenities: string[];
          cancellation_policy: 'flexible_24h' | 'moderate_48h' | 'strict_72h';
          advance_notice_hours: number;
          booking_horizon_days: number;
          payout_bank_name: string | null;
          payout_account_last4: string | null;
          onboarding_step: number;
          submitted_at: string | null;
          notification_preferences: Record<string, boolean>;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_profile_id: string;
          provider_type: ProviderType;
          display_name: string;
          legal_name?: string | null;
          slug: string;
          bio?: string | null;
          status?: ProviderStatus;
          verification_status?: VerificationStatus;
          rating_avg?: number;
          rating_count?: number;
          completed_bookings_count?: number;
          response_time_minutes?: number | null;
          instant_book_enabled?: boolean;
          at_home_enabled?: boolean;
          profile_image_url?: string | null;
          cover_image_url?: string | null;
          languages?: string[];
          amenities?: string[];
          cancellation_policy?: 'flexible_24h' | 'moderate_48h' | 'strict_72h';
          advance_notice_hours?: number;
          booking_horizon_days?: number;
          payout_bank_name?: string | null;
          payout_account_last4?: string | null;
          onboarding_step?: number;
          submitted_at?: string | null;
          notification_preferences?: Record<string, boolean>;
          published_at?: string | null;
        };
        Update: {
          provider_type?: ProviderType;
          display_name?: string;
          legal_name?: string | null;
          slug?: string;
          bio?: string | null;
          status?: ProviderStatus;
          verification_status?: VerificationStatus;
          instant_book_enabled?: boolean;
          at_home_enabled?: boolean;
          profile_image_url?: string | null;
          cover_image_url?: string | null;
          languages?: string[];
          amenities?: string[];
          cancellation_policy?: 'flexible_24h' | 'moderate_48h' | 'strict_72h';
          advance_notice_hours?: number;
          booking_horizon_days?: number;
          payout_bank_name?: string | null;
          payout_account_last4?: string | null;
          onboarding_step?: number;
          submitted_at?: string | null;
          notification_preferences?: Record<string, boolean>;
          published_at?: string | null;
        };
        Relationships: [];
      };
      favourites: {
        Row: {
          id: string;
          customer_id: string;
          provider_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          provider_id: string;
        };
        Update: never;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          booking_id: string;
          customer_id: string;
          provider_id: string;
          rating: number;
          comment: string | null;
          provider_reply: string | null;
          provider_replied_at: string | null;
          moderation_status: 'published' | 'hidden' | 'removed';
          moderated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          customer_id: string;
          provider_id: string;
          rating: number;
          comment?: string | null;
        };
        Update: {
          provider_reply?: string | null;
          moderation_status?: 'published' | 'hidden' | 'removed';
        };
        Relationships: [];
      };
      disputes: {
        Row: {
          id: string;
          booking_id: string;
          opened_by: string;
          against_provider_id: string;
          reason_category: 'no_show' | 'service_quality' | 'payment_issue' | 'safety' | 'other';
          description: string;
          evidence_urls: string[];
          status:
            | 'open'
            | 'under_review'
            | 'resolved_customer_refund'
            | 'resolved_provider_favour'
            | 'closed';
          resolution_notes: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          opened_by: string;
          against_provider_id: string;
          reason_category: string;
          description: string;
          evidence_urls?: string[];
        };
        Update: {
          status?: string;
          resolution_notes?: string | null;
        };
        Relationships: [];
      };
      platform_fee_rules: {
        Row: {
          id: string;
          name: string;
          commission_bps: number;
          fixed_fee_kobo: number;
          is_active: boolean;
          effective_from: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          commission_bps: number;
          fixed_fee_kobo?: number;
          is_active?: boolean;
        };
        Update: {
          is_active?: boolean;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          booking_id: string;
          customer_id: string;
          provider_id: string;
          reference: string;
          idempotency_key: string | null;
          payment_kind: 'deposit' | 'full' | 'balance';
          currency: string;
          amount_kobo: number;
          platform_fee_kobo: number;
          provider_net_kobo: number;
          commission_bps_snapshot: number;
          gateway: 'paystack';
          gateway_access_code: string | null;
          authorization_url: string | null;
          status:
            | 'initialized'
            | 'pending'
            | 'succeeded'
            | 'failed'
            | 'abandoned'
            | 'refunded'
            | 'partially_refunded';
          paid_at: string | null;
          verified_at: string | null;
          failure_reason: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          customer_id: string;
          provider_id: string;
          reference: string;
          idempotency_key?: string | null;
          payment_kind: 'deposit' | 'full' | 'balance';
          currency?: string;
          amount_kobo: number;
          platform_fee_kobo?: number;
          provider_net_kobo?: number;
          commission_bps_snapshot?: number;
          gateway?: 'paystack';
          gateway_access_code?: string | null;
          authorization_url?: string | null;
          status?: string;
          metadata?: Record<string, unknown>;
        };
        Update: {
          gateway_access_code?: string | null;
          authorization_url?: string | null;
          status?: string;
          failure_reason?: string | null;
        };
        Relationships: [];
      };
      payment_events: {
        Row: {
          id: string;
          payment_id: string | null;
          gateway: string;
          event_id: string;
          event_type: string;
          reference: string | null;
          signature_verified: boolean;
          payload_hash: string | null;
          raw_payload: Record<string, unknown>;
          processed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          payment_id?: string | null;
          gateway?: string;
          event_id: string;
          event_type: string;
          reference?: string | null;
          signature_verified?: boolean;
        };
        Update: never;
        Relationships: [];
      };
      ledger_entries: {
        Row: {
          id: string;
          booking_id: string;
          payment_id: string | null;
          provider_id: string;
          entry_type:
            | 'customer_charge'
            | 'platform_commission'
            | 'provider_payable'
            | 'refund_debit'
            | 'commission_reversal'
            | 'payout_debit';
          direction: 'credit' | 'debit';
          amount_kobo: number;
          currency: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          payment_id?: string | null;
          provider_id: string;
          entry_type: string;
          direction: 'credit' | 'debit';
          amount_kobo: number;
          currency?: string;
          description?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      refunds: {
        Row: {
          id: string;
          payment_id: string;
          booking_id: string;
          initiated_by: string | null;
          amount_kobo: number;
          reason: string;
          status: 'pending' | 'processed' | 'failed';
          gateway_refund_id: string | null;
          processed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          payment_id: string;
          booking_id: string;
          initiated_by?: string | null;
          amount_kobo: number;
          reason: string;
          status?: string;
        };
        Update: {
          status?: string;
        };
        Relationships: [];
      };
      provider_bank_accounts: {
        Row: {
          id: string;
          provider_id: string;
          bank_name: string;
          bank_code: string;
          account_number_last4: string;
          account_name: string;
          paystack_recipient_code: string | null;
          is_verified: boolean;
          is_primary: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          bank_name: string;
          bank_code: string;
          account_number_last4: string;
          account_name: string;
          paystack_recipient_code?: string | null;
          is_verified?: boolean;
          is_primary?: boolean;
        };
        Update: {
          is_verified?: boolean;
          is_primary?: boolean;
        };
        Relationships: [];
      };
      payouts: {
        Row: {
          id: string;
          provider_id: string;
          bank_account_id: string | null;
          amount_kobo: number;
          currency: string;
          status: 'pending' | 'processing' | 'paid' | 'failed';
          reference: string;
          initiated_by: string | null;
          paid_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          bank_account_id?: string | null;
          amount_kobo: number;
          currency?: string;
          status?: string;
          reference: string;
          initiated_by?: string | null;
          notes?: string | null;
        };
        Update: {
          status?: string;
          paid_at?: string | null;
          notes?: string | null;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          booking_reference: string;
          customer_id: string;
          provider_id: string;
          service_id: string;
          provider_member_id: string | null;
          location_id: string | null;
          customer_address_id: string | null;
          service_area_id: string | null;
          service_mode: 'in_store' | 'at_home';
          booking_flow: 'instant' | 'approval';
          status:
            | 'held'
            | 'requested'
            | 'approved_pending_payment'
            | 'proposed_new_time'
            | 'confirmed'
            | 'in_progress'
            | 'completed'
            | 'cancelled_by_customer'
            | 'cancelled_by_provider'
            | 'declined'
            | 'expired'
            | 'no_show';
          starts_at: string;
          ends_at: string;
          timezone: string;
          proposed_starts_at: string | null;
          proposed_ends_at: string | null;
          service_price_kobo: number;
          travel_fee_kobo: number;
          deposit_due_kobo: number;
          total_kobo: number;
          cancellation_policy_snapshot: string;
          free_cancel_until: string | null;
          idempotency_key: string | null;
          hold_expires_at: string | null;
          customer_notes: string | null;
          cancellation_reason: string | null;
          cancelled_by: string | null;
          cancelled_at: string | null;
          rescheduled_from_booking_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_reference: string;
          customer_id: string;
          provider_id: string;
          service_id: string;
          service_mode: 'in_store' | 'at_home';
          booking_flow: 'instant' | 'approval';
          status: string;
          starts_at: string;
          ends_at: string;
          service_price_kobo: number;
          total_kobo: number;
        };
        Update: {
          status?: string;
          cancellation_reason?: string | null;
        };
        Relationships: [];
      };
      slot_holds: {
        Row: {
          id: string;
          booking_id: string;
          provider_id: string;
          provider_member_id: string | null;
          starts_at: string;
          ends_at: string;
          expires_at: string;
          released_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          provider_id: string;
          starts_at: string;
          ends_at: string;
          expires_at: string;
        };
        Update: {
          released_at?: string | null;
        };
        Relationships: [];
      };
      booking_status_history: {
        Row: {
          id: string;
          booking_id: string;
          from_status: string | null;
          to_status: string;
          actor_id: string | null;
          actor_role: string;
          reason: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          from_status?: string | null;
          to_status: string;
          actor_id?: string | null;
          actor_role: string;
          reason?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      booking_notifications: {
        Row: {
          id: string;
          recipient_profile_id: string;
          booking_id: string | null;
          event_type: string;
          channel: 'in_app' | 'email';
          delivery_status: 'pending' | 'delivered' | 'skipped_no_provider' | 'failed';
          title: string;
          body: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_profile_id: string;
          booking_id?: string | null;
          event_type: string;
          channel: 'in_app' | 'email';
          delivery_status: 'pending' | 'delivered' | 'skipped_no_provider' | 'failed';
          title: string;
          body: string;
        };
        Update: {
          read_at?: string | null;
        };
        Relationships: [];
      };
      provider_availability_rules: {
        Row: {
          id: string;
          provider_id: string;
          provider_member_id: string | null;
          location_id: string | null;
          day_of_week: number;
          start_time: string;
          end_time: string;
          is_available: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          provider_member_id?: string | null;
          location_id?: string | null;
          day_of_week: number;
          start_time: string;
          end_time: string;
          is_available?: boolean;
        };
        Update: {
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
          is_available?: boolean;
        };
        Relationships: [];
      };
      provider_availability_exceptions: {
        Row: {
          id: string;
          provider_id: string;
          provider_member_id: string | null;
          exception_date: string;
          is_closed: boolean;
          start_time: string | null;
          end_time: string | null;
          reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          provider_member_id?: string | null;
          exception_date: string;
          is_closed?: boolean;
          start_time?: string | null;
          end_time?: string | null;
          reason?: string | null;
        };
        Update: {
          exception_date?: string;
          is_closed?: boolean;
          start_time?: string | null;
          end_time?: string | null;
          reason?: string | null;
        };
        Relationships: [];
      };
      provider_members: {
        Row: {
          id: string;
          provider_id: string;
          profile_id: string;
          role: ProviderMemberRole;
          display_title: string | null;
          is_active: boolean;
          invited_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          profile_id: string;
          role?: ProviderMemberRole;
          display_title?: string | null;
          is_active?: boolean;
          invited_by?: string | null;
        };
        Update: {
          role?: ProviderMemberRole;
          display_title?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      provider_locations: {
        Row: {
          id: string;
          provider_id: string;
          name: string;
          address_line: string;
          area: string;
          city: string;
          state: string;
          country: string;
          latitude: number | null;
          longitude: number | null;
          phone: string | null;
          timezone: string;
          is_primary: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          name: string;
          address_line: string;
          area: string;
          city?: string;
          state?: string;
          country?: string;
          latitude?: number | null;
          longitude?: number | null;
          phone?: string | null;
          timezone?: string;
          is_primary?: boolean;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          address_line?: string;
          area?: string;
          city?: string;
          state?: string;
          latitude?: number | null;
          longitude?: number | null;
          phone?: string | null;
          is_primary?: boolean;
          is_active?: boolean;
        };
        Relationships: [];
      };
      provider_service_areas: {
        Row: {
          id: string;
          provider_id: string;
          city: string;
          area: string;
          center_latitude: number | null;
          center_longitude: number | null;
          radius_km: number | null;
          travel_fee_kobo: number;
          minimum_booking_kobo: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          city?: string;
          area: string;
          center_latitude?: number | null;
          center_longitude?: number | null;
          radius_km?: number | null;
          travel_fee_kobo?: number;
          minimum_booking_kobo?: number;
          is_active?: boolean;
        };
        Update: {
          city?: string;
          area?: string;
          radius_km?: number | null;
          travel_fee_kobo?: number;
          minimum_booking_kobo?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      provider_verifications: {
        Row: {
          id: string;
          provider_id: string;
          verification_type: 'identity' | 'business' | 'address' | 'payout';
          status: 'pending' | 'approved' | 'rejected' | 'expired';
          document_type: string | null;
          document_storage_path: string | null;
          document_hash: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          rejection_reason: string | null;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          verification_type: 'identity' | 'business' | 'address' | 'payout';
          status?: 'pending' | 'approved' | 'rejected' | 'expired';
          document_type?: string | null;
          document_storage_path?: string | null;
          document_hash?: string | null;
        };
        Update: {
          status?: 'pending' | 'approved' | 'rejected' | 'expired';
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          rejection_reason?: string | null;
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
          provider_id: string | null;
          category_id: string | null;
          name: string;
          slug: string | null;
          description: string | null;
          category: 'haircut' | 'spa' | 'package' | null;
          price: number;
          duration: number;
          duration_minutes: number | null;
          buffer_before_minutes: number;
          buffer_after_minutes: number;
          in_store_price_kobo: number | null;
          at_home_price_kobo: number | null;
          at_home_travel_fee_kobo: number;
          deposit_type: DepositType;
          deposit_fixed_kobo: number | null;
          deposit_percentage: number | null;
          booking_mode: BookingMode;
          is_in_store: boolean;
          is_at_home: boolean;
          is_active: boolean;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id?: string | null;
          category_id?: string | null;
          name: string;
          slug?: string | null;
          description?: string | null;
          category?: 'haircut' | 'spa' | 'package' | null;
          price: number;
          duration: number;
          duration_minutes?: number | null;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          in_store_price_kobo?: number | null;
          at_home_price_kobo?: number | null;
          at_home_travel_fee_kobo?: number;
          deposit_type?: DepositType;
          deposit_fixed_kobo?: number | null;
          deposit_percentage?: number | null;
          booking_mode?: BookingMode;
          is_in_store?: boolean;
          is_at_home?: boolean;
          is_active?: boolean;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          name?: string;
          slug?: string | null;
          description?: string | null;
          category?: 'haircut' | 'spa' | 'package' | null;
          price?: number;
          duration?: number;
          duration_minutes?: number | null;
          in_store_price_kobo?: number | null;
          at_home_price_kobo?: number | null;
          at_home_travel_fee_kobo?: number;
          deposit_type?: DepositType;
          deposit_fixed_kobo?: number | null;
          deposit_percentage?: number | null;
          booking_mode?: BookingMode;
          is_in_store?: boolean;
          is_at_home?: boolean;
          is_active?: boolean;
          is_published?: boolean;
        };
        Relationships: [];
      };
      portfolio_media: {
        Row: {
          id: string;
          provider_id: string;
          service_id: string | null;
          media_type: 'image' | 'video';
          storage_path: string | null;
          public_url: string;
          caption: string | null;
          sort_order: number;
          moderation_status: ModerationStatus;
          is_cover: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          provider_id: string;
          service_id?: string | null;
          media_type?: 'image' | 'video';
          storage_path?: string | null;
          public_url: string;
          caption?: string | null;
          sort_order?: number;
          moderation_status?: ModerationStatus;
          is_cover?: boolean;
        };
        Update: {
          caption?: string | null;
          sort_order?: number;
          moderation_status?: ModerationStatus;
          is_cover?: boolean;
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
      is_provider_member: {
        Args: { target_provider_id: string };
        Returns: boolean;
      };
      is_provider_manager: {
        Args: { target_provider_id: string };
        Returns: boolean;
      };
      is_provider_published: {
        Args: { target_provider_id: string };
        Returns: boolean;
      };
      current_user_role: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      create_marketplace_booking: {
        Args: {
          p_provider_id: string;
          p_service_id: string;
          p_service_mode: string;
          p_starts_at: string;
          p_ends_at: string;
          p_location_id?: string | null;
          p_customer_address_id?: string | null;
          p_service_area_id?: string | null;
          p_provider_member_id?: string | null;
          p_idempotency_key?: string | null;
          p_customer_notes?: string | null;
          p_rescheduled_from_booking_id?: string | null;
        };
        Returns: Database['public']['Tables']['bookings']['Row'];
      };
      provider_respond_booking: {
        Args: {
          p_booking_id: string;
          p_action: string;
          p_reason?: string | null;
          p_proposed_starts_at?: string | null;
          p_proposed_ends_at?: string | null;
        };
        Returns: Database['public']['Tables']['bookings']['Row'];
      };
      customer_respond_booking: {
        Args: {
          p_booking_id: string;
          p_action: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['bookings']['Row'];
      };
      expire_stale_booking_holds: {
        Args: Record<string, never>;
        Returns: number;
      };
      confirm_payment_and_booking: {
        Args: {
          p_reference: string;
          p_amount_kobo: number;
          p_currency: string;
          p_event_id: string;
          p_event_type: string;
          p_raw_payload?: Record<string, unknown>;
        };
        Returns: Database['public']['Tables']['payments']['Row'];
      };
      mark_payment_failed_and_release: {
        Args: {
          p_reference: string;
          p_status?: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['payments']['Row'];
      };
      record_payment_refund: {
        Args: {
          p_payment_id: string;
          p_amount_kobo: number;
          p_reason: string;
          p_actor_id: string;
        };
        Returns: Database['public']['Tables']['refunds']['Row'];
      };
      admin_review_verification: {
        Args: {
          p_verification_id: string;
          p_decision: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['provider_verifications']['Row'];
      };
      admin_review_provider: {
        Args: {
          p_provider_id: string;
          p_decision: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['providers']['Row'];
      };
      admin_set_account_status: {
        Args: {
          p_profile_id: string;
          p_status: string;
          p_reason: string;
        };
        Returns: Database['public']['Tables']['profiles']['Row'];
      };
      admin_moderate_portfolio: {
        Args: {
          p_media_id: string;
          p_status: string;
          p_reason?: string | null;
        };
        Returns: Database['public']['Tables']['portfolio_media']['Row'];
      };
      admin_update_commission_rule: {
        Args: {
          p_commission_bps: number;
          p_fixed_fee_kobo: number;
          p_name: string;
          p_reason: string;
        };
        Returns: Database['public']['Tables']['platform_fee_rules']['Row'];
      };
      admin_resolve_dispute: {
        Args: {
          p_dispute_id: string;
          p_status: string;
          p_resolution_notes: string;
        };
        Returns: Database['public']['Tables']['disputes']['Row'];
      };
      submit_verified_review: {
        Args: {
          p_booking_id: string;
          p_rating: number;
          p_comment?: string | null;
        };
        Returns: Database['public']['Tables']['reviews']['Row'];
      };
      provider_reply_to_review: {
        Args: {
          p_review_id: string;
          p_reply: string;
        };
        Returns: Database['public']['Tables']['reviews']['Row'];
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
export type MarketplaceArea =
  Database['public']['Tables']['marketplace_areas']['Row'];
export type ServiceCategory =
  Database['public']['Tables']['service_categories']['Row'];
export type Provider = Database['public']['Tables']['providers']['Row'];
export type ProviderLocation =
  Database['public']['Tables']['provider_locations']['Row'];
export type ProviderServiceArea =
  Database['public']['Tables']['provider_service_areas']['Row'];
export type MarketplaceService =
  Database['public']['Tables']['services']['Row'];
export type PortfolioMedia =
  Database['public']['Tables']['portfolio_media']['Row'];
