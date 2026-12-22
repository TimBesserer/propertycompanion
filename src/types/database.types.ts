/**
 * Database types.
 *
 * Hand-authored in this session to exactly mirror `supabase/migrations/` —
 * the Supabase CLI is not installed in the build environment, so
 * `supabase gen types` could not be run. Once the project is linked, replace
 * this file wholesale (do not edit it by hand from then on):
 *
 *   supabase gen types typescript --project-id <ref> > src/types/database.types.ts
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string | null;
          role: string;
          full_name: string | null;
          phone: string | null;
          email: string | null;
          contact_pref: string;
          sms_opt_out: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          role?: string;
          full_name?: string | null;
          phone?: string | null;
          email?: string | null;
          contact_pref?: string;
          sms_opt_out?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          role?: string;
          full_name?: string | null;
          phone?: string | null;
          email?: string | null;
          contact_pref?: string;
          sms_opt_out?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      properties: {
        Row: {
          id: string;
          owner_id: string;
          address: string;
          city: string | null;
          area: string;
          type: string;
          size_band: string;
          driveway_notes: string | null;
          lawn_notes: string | null;
          access_notes: string | null;
          service_notes: string | null;
          route_order: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          address: string;
          city?: string | null;
          area?: string;
          type?: string;
          size_band?: string;
          driveway_notes?: string | null;
          lawn_notes?: string | null;
          access_notes?: string | null;
          service_notes?: string | null;
          route_order?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          address?: string;
          city?: string | null;
          area?: string;
          type?: string;
          size_band?: string;
          driveway_notes?: string | null;
          lawn_notes?: string | null;
          access_notes?: string | null;
          service_notes?: string | null;
          route_order?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'properties_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      memberships: {
        Row: {
          id: string;
          property_id: string;
          tier: string;
          monthly_price_cents: number;
          status: string;
          billing_method: string | null;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          started_on: string | null;
          ended_on: string | null;
          is_founding: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          tier: string;
          monthly_price_cents: number;
          status?: string;
          billing_method?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          started_on?: string | null;
          ended_on?: string | null;
          is_founding?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          tier?: string;
          monthly_price_cents?: number;
          status?: string;
          billing_method?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          started_on?: string | null;
          ended_on?: string | null;
          is_founding?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'memberships_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
      dispatch_events: {
        Row: {
          id: string;
          event_date: string;
          trigger_note: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          event_date?: string;
          trigger_note?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          event_date?: string;
          trigger_note?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      visits: {
        Row: {
          id: string;
          property_id: string;
          dispatch_event_id: string | null;
          visit_type: string;
          status: string;
          scheduled_for: string | null;
          completed_at: string | null;
          tech_notes: string | null;
          client_visible_note: string | null;
          skip_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          dispatch_event_id?: string | null;
          visit_type: string;
          status?: string;
          scheduled_for?: string | null;
          completed_at?: string | null;
          tech_notes?: string | null;
          client_visible_note?: string | null;
          skip_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          dispatch_event_id?: string | null;
          visit_type?: string;
          status?: string;
          scheduled_for?: string | null;
          completed_at?: string | null;
          tech_notes?: string | null;
          client_visible_note?: string | null;
          skip_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'visits_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'visits_dispatch_event_id_fkey';
            columns: ['dispatch_event_id'];
            isOneToOne: false;
            referencedRelation: 'dispatch_events';
            referencedColumns: ['id'];
          },
        ];
      };
      visit_photos: {
        Row: {
          id: string;
          visit_id: string;
          storage_path: string;
          thumb_path: string | null;
          caption: string | null;
          sort_order: number;
          kind: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          visit_id: string;
          storage_path: string;
          thumb_path?: string | null;
          caption?: string | null;
          sort_order?: number;
          kind?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          visit_id?: string;
          storage_path?: string;
          thumb_path?: string | null;
          caption?: string | null;
          sort_order?: number;
          kind?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'visit_photos_visit_id_fkey';
            columns: ['visit_id'];
            isOneToOne: false;
            referencedRelation: 'visits';
            referencedColumns: ['id'];
          },
        ];
      };
      family_links: {
        Row: {
          id: string;
          client_id: string;
          family_id: string | null;
          property_id: string;
          invite_email: string;
          invited_name: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          family_id?: string | null;
          property_id: string;
          invite_email: string;
          invited_name?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          client_id?: string;
          family_id?: string | null;
          property_id?: string;
          invite_email?: string;
          invited_name?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'family_links_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'family_links_family_id_fkey';
            columns: ['family_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'family_links_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
      leads: {
        Row: {
          id: string;
          name: string;
          phone: string;
          email: string | null;
          address: string | null;
          area: string | null;
          service_interest: string | null;
          heard_from: string | null;
          notes: string | null;
          status: string;
          converted_property_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          phone: string;
          email?: string | null;
          address?: string | null;
          area?: string | null;
          service_interest?: string | null;
          heard_from?: string | null;
          notes?: string | null;
          status?: string;
          converted_property_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          phone?: string;
          email?: string | null;
          address?: string | null;
          area?: string | null;
          service_interest?: string | null;
          heard_from?: string | null;
          notes?: string | null;
          status?: string;
          converted_property_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'leads_converted_property_id_fkey';
            columns: ['converted_property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
      invoices: {
        Row: {
          id: string;
          membership_id: string | null;
          property_id: string;
          period_label: string;
          amount_cents: number;
          tax_cents: number;
          total_cents: number;
          status: string;
          method: string;
          stripe_invoice_id: string | null;
          paid_at: string | null;
          line_items: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          membership_id?: string | null;
          property_id: string;
          period_label: string;
          amount_cents: number;
          tax_cents?: number;
          total_cents?: number;
          status?: string;
          method?: string;
          stripe_invoice_id?: string | null;
          paid_at?: string | null;
          line_items?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          membership_id?: string | null;
          property_id?: string;
          period_label?: string;
          amount_cents?: number;
          tax_cents?: number;
          total_cents?: number;
          status?: string;
          method?: string;
          stripe_invoice_id?: string | null;
          paid_at?: string | null;
          line_items?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'invoices_membership_id_fkey';
            columns: ['membership_id'];
            isOneToOne: false;
            referencedRelation: 'memberships';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invoices_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
      add_on_jobs: {
        Row: {
          id: string;
          property_id: string;
          job_type: string;
          description: string | null;
          hours: number | null;
          amount_cents: number;
          status: string;
          visit_id: string | null;
          scheduled_for: string | null;
          invoice_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          job_type: string;
          description?: string | null;
          hours?: number | null;
          amount_cents?: number;
          status?: string;
          visit_id?: string | null;
          scheduled_for?: string | null;
          invoice_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          job_type?: string;
          description?: string | null;
          hours?: number | null;
          amount_cents?: number;
          status?: string;
          visit_id?: string | null;
          scheduled_for?: string | null;
          invoice_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'add_on_jobs_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'add_on_jobs_visit_id_fkey';
            columns: ['visit_id'];
            isOneToOne: false;
            referencedRelation: 'visits';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'add_on_jobs_invoice_id_fkey';
            columns: ['invoice_id'];
            isOneToOne: false;
            referencedRelation: 'invoices';
            referencedColumns: ['id'];
          },
        ];
      };
      staff_allowlist: {
        Row: {
          email: string;
          full_name: string | null;
          created_at: string;
        };
        Insert: {
          email: string;
          full_name?: string | null;
          created_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      cancel_requests: {
        Row: {
          id: string;
          membership_id: string;
          property_id: string;
          profile_id: string;
          reason: string | null;
          status: string;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          membership_id: string;
          property_id: string;
          profile_id: string;
          reason?: string | null;
          status?: string;
          created_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          membership_id?: string;
          property_id?: string;
          profile_id?: string;
          reason?: string | null;
          status?: string;
          created_at?: string;
          resolved_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'cancel_requests_membership_id_fkey';
            columns: ['membership_id'];
            isOneToOne: false;
            referencedRelation: 'memberships';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cancel_requests_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cancel_requests_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          visit_id: string | null;
          dispatch_event_id: string | null;
          profile_id: string | null;
          property_id: string | null;
          kind: string;
          channel: string;
          status: string;
          recipient: string | null;
          provider_id: string | null;
          error: string | null;
          payload: Json;
          dedupe_key: string | null;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          visit_id?: string | null;
          dispatch_event_id?: string | null;
          profile_id?: string | null;
          property_id?: string | null;
          kind: string;
          channel: string;
          status?: string;
          recipient?: string | null;
          provider_id?: string | null;
          error?: string | null;
          payload?: Json;
          dedupe_key?: string | null;
          sent_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          visit_id?: string | null;
          dispatch_event_id?: string | null;
          profile_id?: string | null;
          property_id?: string | null;
          kind?: string;
          channel?: string;
          status?: string;
          recipient?: string | null;
          provider_id?: string | null;
          error?: string | null;
          payload?: Json;
          dedupe_key?: string | null;
          sent_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_visit_id_fkey';
            columns: ['visit_id'];
            isOneToOne: false;
            referencedRelation: 'visits';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_dispatch_event_id_fkey';
            columns: ['dispatch_event_id'];
            isOneToOne: false;
            referencedRelation: 'dispatch_events';
            referencedColumns: ['id'];
          },
        ];
      };
      stripe_refs: {
        Row: {
          key: string;
          stripe_id: string;
          kind: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          stripe_id: string;
          kind: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          key?: string;
          stripe_id?: string;
          kind?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stripe_events: {
        Row: {
          id: string;
          type: string;
          processed_at: string;
        };
        Insert: {
          id: string;
          type: string;
          processed_at?: string;
        };
        Update: {
          id?: string;
          type?: string;
          processed_at?: string;
        };
        Relationships: [];
      };
      inbound_messages: {
        Row: {
          id: string;
          from_number: string;
          body: string | null;
          profile_id: string | null;
          provider_id: string | null;
          forwarded_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          from_number: string;
          body?: string | null;
          profile_id?: string | null;
          provider_id?: string | null;
          forwarded_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          from_number?: string;
          body?: string | null;
          profile_id?: string | null;
          provider_id?: string | null;
          forwarded_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'inbound_messages_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_profile_id: { Args: Record<PropertyKey, never>; Returns: string };
      my_role: { Args: Record<PropertyKey, never>; Returns: string };
      owns_property: { Args: { p_property_id: string }; Returns: boolean };
      family_has_property: { Args: { p_property_id: string }; Returns: boolean };
      can_view_visit: { Args: { p_visit_id: string }; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

/* -------------------------------------------------------------------------
 * Convenience aliases used throughout the app.
 * ---------------------------------------------------------------------- */
type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
