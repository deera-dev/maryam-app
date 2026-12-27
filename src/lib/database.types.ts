export type Json =
  string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      addition_kinds: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'addition_kinds_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'addition_kinds_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      audit_log: {
        Row: {
          action: Database['public']['Enums']['audit_action']
          after_data: Json | null
          app_version: string | null
          before_data: Json | null
          brand_id: string | null
          company_id: string
          device: string | null
          document_number: string | null
          id: number
          linked_ids: string[] | null
          occurred_at: string
          parent_id: string | null
          permission_granted_by: string | null
          permission_id: string | null
          reason: string | null
          record_id: string
          search_text: string | null
          staff_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: Database['public']['Enums']['audit_action']
          after_data?: Json | null
          app_version?: string | null
          before_data?: Json | null
          brand_id?: string | null
          company_id: string
          device?: string | null
          document_number?: string | null
          id?: never
          linked_ids?: never
          occurred_at?: string
          parent_id?: string | null
          permission_granted_by?: string | null
          permission_id?: string | null
          reason?: string | null
          record_id: string
          search_text?: never
          staff_id?: string | null
          table_name: string
        }
        Update: {
          action?: Database['public']['Enums']['audit_action']
          after_data?: Json | null
          app_version?: string | null
          before_data?: Json | null
          brand_id?: string | null
          company_id?: string
          device?: string | null
          document_number?: string | null
          id?: never
          linked_ids?: never
          occurred_at?: string
          parent_id?: string | null
          permission_granted_by?: string | null
          permission_id?: string | null
          reason?: string | null
          record_id?: string
          search_text?: never
          staff_id?: string | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'audit_log_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'audit_log_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'audit_log_permission_granted_by_fkey'
            columns: ['permission_granted_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'audit_log_staff_id_fkey'
            columns: ['staff_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      brand_settings: {
        Row: {
          address: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          daily_notification_time: string | null
          daily_summary_parts: Database['public']['Enums']['daily_summary_part'][]
          document_footer: string | null
          enabled_features: string[]
          logo_path: string | null
          pay_day: number
          primary_color: string | null
          session_timeout_minutes: number | null
          sewing_day_limit: number | null
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          daily_notification_time?: string | null
          daily_summary_parts?: Database['public']['Enums']['daily_summary_part'][]
          document_footer?: string | null
          enabled_features?: string[]
          logo_path?: string | null
          pay_day?: number
          primary_color?: string | null
          session_timeout_minutes?: number | null
          sewing_day_limit?: number | null
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          daily_notification_time?: string | null
          daily_summary_parts?: Database['public']['Enums']['daily_summary_part'][]
          document_footer?: string | null
          enabled_features?: string[]
          logo_path?: string | null
          pay_day?: number
          primary_color?: string | null
          session_timeout_minutes?: number | null
          sewing_day_limit?: number | null
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'brand_settings_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: true
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'brand_settings_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      brands: {
        Row: {
          archived_at: string | null
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          subdomain: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          subdomain: string
        }
        Update: {
          archived_at?: string | null
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          subdomain?: string
        }
        Relationships: [
          {
            foreignKeyName: 'brands_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'brands_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      cash_accounts: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: Database['public']['Enums']['cash_account_kind']
          location_id: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database['public']['Enums']['cash_account_kind']
          location_id?: string | null
          name: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database['public']['Enums']['cash_account_kind']
          location_id?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'cash_accounts_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_accounts_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_accounts_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      cash_advance_movements: {
        Row: {
          amount: number
          brand_id: string
          cash_account_id: string | null
          created_at: string
          created_by: string | null
          document_number: string | null
          id: string
          kind: Database['public']['Enums']['cash_advance_kind']
          note: string | null
          occurred_on: string
          salary_payment_id: string | null
          staff_salary_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          wage_payment_id: string | null
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          id?: string
          kind: Database['public']['Enums']['cash_advance_kind']
          note?: string | null
          occurred_on: string
          salary_payment_id?: string | null
          staff_salary_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worker_id?: string | null
        }
        Update: {
          amount?: number
          brand_id?: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          id?: string
          kind?: Database['public']['Enums']['cash_advance_kind']
          note?: string | null
          occurred_on?: string
          salary_payment_id?: string | null
          staff_salary_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cash_advance_movements_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_advance_movements_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_advance_movements_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_advance_movements_salary_payment_id_brand_id_fkey'
            columns: ['salary_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'salary_payments'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_advance_movements_staff_salary_id_brand_id_fkey'
            columns: ['staff_salary_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'staff_salaries'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_advance_movements_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_advance_movements_wage_payment_id_brand_id_fkey'
            columns: ['wage_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'wage_payments'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_advance_movements_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      cash_categories: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          is_automatic: boolean
          is_business_expense: boolean
          kind: Database['public']['Enums']['cash_category_kind']
          name: string
          source_key: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_automatic?: never
          is_business_expense?: boolean
          kind: Database['public']['Enums']['cash_category_kind']
          name: string
          source_key?: string | null
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_automatic?: never
          is_business_expense?: boolean
          kind?: Database['public']['Enums']['cash_category_kind']
          name?: string
          source_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cash_categories_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_categories_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      cash_closings: {
        Row: {
          brand_id: string
          cash_account_id: string
          checked_at: string | null
          checked_by: string | null
          counted_amount: number
          created_at: string
          created_by: string | null
          difference: number
          document_number: string
          id: string
          location_id: string
          note: string | null
          recorded_amount: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          cash_account_id: string
          checked_at?: string | null
          checked_by?: string | null
          counted_amount: number
          created_at?: string
          created_by?: string | null
          difference?: never
          document_number: string
          id?: string
          location_id: string
          note?: string | null
          recorded_amount: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          cash_account_id?: string
          checked_at?: string | null
          checked_by?: string | null
          counted_amount?: number
          created_at?: string
          created_by?: string | null
          difference?: never
          document_number?: string
          id?: string
          location_id?: string
          note?: string | null
          recorded_amount?: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cash_closings_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_closings_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_closings_checked_by_fkey'
            columns: ['checked_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_closings_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_closings_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_closings_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      cash_entries: {
        Row: {
          amount: number
          brand_id: string
          cash_account_id: string
          cash_category_id: string | null
          created_at: string
          created_by: string | null
          document_number: string
          fee: number
          id: string
          kind: Database['public']['Enums']['cash_entry_kind']
          note: string | null
          occurred_on: string
          to_account_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          cash_account_id: string
          cash_category_id?: string | null
          created_at?: string
          created_by?: string | null
          document_number: string
          fee?: number
          id?: string
          kind: Database['public']['Enums']['cash_entry_kind']
          note?: string | null
          occurred_on: string
          to_account_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          brand_id?: string
          cash_account_id?: string
          cash_category_id?: string | null
          created_at?: string
          created_by?: string | null
          document_number?: string
          fee?: number
          id?: string
          kind?: Database['public']['Enums']['cash_entry_kind']
          note?: string | null
          occurred_on?: string
          to_account_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cash_entries_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_entries_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_entries_cash_category_id_brand_id_fkey'
            columns: ['cash_category_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_categories'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_entries_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_entries_to_account_id_brand_id_fkey'
            columns: ['to_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_entries_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      cash_movements: {
        Row: {
          amount: number
          brand_id: string
          cash_account_id: string
          cash_category_id: string
          created_at: string
          created_by: string | null
          document_number: string
          id: string
          occurred_on: string
          reversed_movement_id: string | null
          source_id: string
          source_type: Database['public']['Enums']['money_source']
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          cash_account_id: string
          cash_category_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          id?: string
          occurred_on: string
          reversed_movement_id?: string | null
          source_id: string
          source_type: Database['public']['Enums']['money_source']
        }
        Update: {
          amount?: number
          brand_id?: string
          cash_account_id?: string
          cash_category_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          id?: string
          occurred_on?: string
          reversed_movement_id?: string | null
          source_id?: string
          source_type?: Database['public']['Enums']['money_source']
        }
        Relationships: [
          {
            foreignKeyName: 'cash_movements_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_movements_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_movements_cash_category_id_brand_id_fkey'
            columns: ['cash_category_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_categories'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cash_movements_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_movements_reversed_movement_id_brand_id_fkey'
            columns: ['reversed_movement_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_movements'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      colors: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'colors_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'colors_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      companies: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      company_developers: {
        Row: {
          company_id: string
          created_at: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          staff_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'company_developers_company_id_staff_id_fkey'
            columns: ['company_id', 'staff_id']
            isOneToOne: true
            referencedRelation: 'company_owners'
            referencedColumns: ['company_id', 'staff_id']
          },
        ]
      }
      company_owners: {
        Row: {
          company_id: string
          created_at: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          staff_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'company_owners_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'company_owners_staff_id_company_id_fkey'
            columns: ['staff_id', 'company_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id', 'company_id']
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          merged_into_id: string | null
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          merged_into_id?: string | null
          name: string
          phone?: string | null
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          merged_into_id?: string | null
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'customers_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'customers_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'customers_merged_into_id_brand_id_fkey'
            columns: ['merged_into_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'customers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      cutters: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          initials: string
          name: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          initials: string
          name: string
          worker_id: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          initials?: string
          name?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'cutters_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutters_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutters_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      cutting_rates: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          effective_from: string
          id: string
          spreads: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          effective_from: string
          id?: string
          spreads: number
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          spreads?: number
        }
        Relationships: [
          {
            foreignKeyName: 'cutting_rates_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_rates_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      cutting_results: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          fabric_colorway_id: string
          id: string
          product_model_id: string
          quantity: number
          size_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          fabric_colorway_id: string
          id?: string
          product_model_id: string
          quantity: number
          size_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          fabric_colorway_id?: string
          id?: string
          product_model_id?: string
          quantity?: number
          size_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'cutting_results_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_results_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_results_fabric_colorway_id_fkey'
            columns: ['fabric_colorway_id']
            isOneToOne: false
            referencedRelation: 'fabric_colorways'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_results_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cutting_results_size_id_brand_id_fkey'
            columns: ['size_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sizes'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      cutting_wage_payments: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          is_correction: boolean
          pieces: number
          product_model_id: string
          rate: number
          spreads: number
          wage_payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_correction: boolean
          pieces: number
          product_model_id: string
          rate: number
          spreads: number
          wage_payment_id: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_correction?: boolean
          pieces?: number
          product_model_id?: string
          rate?: number
          spreads?: number
          wage_payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'cutting_wage_payments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_wage_payments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_wage_payments_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'cutting_wage_payments_wage_payment_id_brand_id_fkey'
            columns: ['wage_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'wage_payments'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      cutting_wages: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          has_own_rate: boolean
          id: string
          product_model_id: string
          rate: number | null
          spreads: number
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          has_own_rate?: boolean
          id?: string
          product_model_id: string
          rate?: number | null
          spreads: number
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          has_own_rate?: boolean
          id?: string
          product_model_id?: string
          rate?: number | null
          spreads?: number
        }
        Relationships: [
          {
            foreignKeyName: 'cutting_wages_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_wages_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cutting_wages_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      deduction_kinds: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'deduction_kinds_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'deduction_kinds_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      deduction_proposals: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          decision: Database['public']['Enums']['deduction_decision']
          finishing_defect_id: string | null
          id: string
          inspection_id: string | null
          note: string | null
          quantity: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          wage_payment_id: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database['public']['Enums']['deduction_decision']
          finishing_defect_id?: string | null
          id?: string
          inspection_id?: string | null
          note?: string | null
          quantity: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worker_id: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: Database['public']['Enums']['deduction_decision']
          finishing_defect_id?: string | null
          id?: string
          inspection_id?: string | null
          note?: string | null
          quantity?: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'deduction_proposals_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'deduction_proposals_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'deduction_proposals_decided_by_fkey'
            columns: ['decided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'deduction_proposals_finishing_defect_id_brand_id_fkey'
            columns: ['finishing_defect_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'finishing_defects'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'deduction_proposals_inspection_id_brand_id_fkey'
            columns: ['inspection_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'inspections'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'deduction_proposals_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'deduction_proposals_wage_payment_id_brand_id_fkey'
            columns: ['wage_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'wage_payments'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'deduction_proposals_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      delivery_note_items: {
        Row: {
          brand_id: string
          delivery_note_id: string
          id: string
          product_item_id: string
          reason: Database['public']['Enums']['stock_difference_reason'] | null
          reason_note: string | null
          received_quantity: number | null
          sent_quantity: number
          settled_at: string | null
          settled_by: string | null
          settlement: Database['public']['Enums']['difference_settlement'] | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          delivery_note_id: string
          id?: string
          product_item_id: string
          reason?: Database['public']['Enums']['stock_difference_reason'] | null
          reason_note?: string | null
          received_quantity?: number | null
          sent_quantity: number
          settled_at?: string | null
          settled_by?: string | null
          settlement?: Database['public']['Enums']['difference_settlement'] | null
        }
        Update: {
          brand_id?: string
          delivery_note_id?: string
          id?: string
          product_item_id?: string
          reason?: Database['public']['Enums']['stock_difference_reason'] | null
          reason_note?: string | null
          received_quantity?: number | null
          sent_quantity?: number
          settled_at?: string | null
          settled_by?: string | null
          settlement?: Database['public']['Enums']['difference_settlement'] | null
        }
        Relationships: [
          {
            foreignKeyName: 'delivery_note_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'delivery_note_items_delivery_note_id_brand_id_fkey'
            columns: ['delivery_note_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'delivery_notes'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'delivery_note_items_product_item_id_brand_id_fkey'
            columns: ['product_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_items'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'delivery_note_items_settled_by_fkey'
            columns: ['settled_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      delivery_notes: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          document_number: string
          from_location_id: string
          id: string
          note: string | null
          received_at: string | null
          received_by: string | null
          to_location_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          from_location_id: string
          id?: string
          note?: string | null
          received_at?: string | null
          received_by?: string | null
          to_location_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          from_location_id?: string
          id?: string
          note?: string | null
          received_at?: string | null
          received_by?: string | null
          to_location_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'delivery_notes_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'delivery_notes_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'delivery_notes_from_location_id_brand_id_fkey'
            columns: ['from_location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'delivery_notes_received_by_fkey'
            columns: ['received_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'delivery_notes_to_location_id_brand_id_fkey'
            columns: ['to_location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'delivery_notes_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      document_numbers: {
        Row: {
          brand_id: string
          last_number: number
          period: string
          prefix: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          last_number: number
          period: string
          prefix: string
        }
        Update: {
          brand_id?: string
          last_number?: number
          period?: string
          prefix?: string
        }
        Relationships: [
          {
            foreignKeyName: 'document_numbers_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
        ]
      }
      document_prefixes: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          document_type: Database['public']['Enums']['document_type']
          id: string
          prefix: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          document_type: Database['public']['Enums']['document_type']
          id?: string
          prefix: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          document_type?: Database['public']['Enums']['document_type']
          id?: string
          prefix?: string
        }
        Relationships: [
          {
            foreignKeyName: 'document_prefixes_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'document_prefixes_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      fabric_colorways: {
        Row: {
          archived_at: string | null
          brand_id: string
          code: string | null
          color_id: string
          created_at: string
          created_by: string | null
          fabric_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          code?: string | null
          color_id: string
          created_at?: string
          created_by?: string | null
          fabric_id: string
          id?: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          code?: string | null
          color_id?: string
          created_at?: string
          created_by?: string | null
          fabric_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'fabric_colorways_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabric_colorways_color_id_brand_id_fkey'
            columns: ['color_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'colors'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'fabric_colorways_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabric_colorways_fabric_id_brand_id_fkey'
            columns: ['fabric_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fabrics'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      fabric_lots: {
        Row: {
          brand_id: string
          code: string
          created_at: string
          created_by: string | null
          fabric_colorway_id: string
          fabric_id: string
          id: string
          purchase_id: string
          quantity: number
          total_price: number | null
          unit_price: number | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          code: string
          created_at?: string
          created_by?: string | null
          fabric_colorway_id: string
          fabric_id: string
          id?: string
          purchase_id: string
          quantity: number
          total_price?: number | null
          unit_price?: number | null
        }
        Update: {
          brand_id?: string
          code?: string
          created_at?: string
          created_by?: string | null
          fabric_colorway_id?: string
          fabric_id?: string
          id?: string
          purchase_id?: string
          quantity?: number
          total_price?: number | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'fabric_lots_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabric_lots_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabric_lots_fabric_colorway_id_fabric_id_fkey'
            columns: ['fabric_colorway_id', 'fabric_id']
            isOneToOne: false
            referencedRelation: 'fabric_colorways'
            referencedColumns: ['id', 'fabric_id']
          },
          {
            foreignKeyName: 'fabric_lots_fabric_id_brand_id_fkey'
            columns: ['fabric_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fabrics'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'fabric_lots_purchase_id_brand_id_fkey'
            columns: ['purchase_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'purchases'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      fabric_types: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'fabric_types_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabric_types_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      fabric_usages: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          fabric_lot_id: string
          id: string
          product_model_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          fabric_lot_id: string
          id?: string
          product_model_id: string
          quantity: number
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          fabric_lot_id?: string
          id?: string
          product_model_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: 'fabric_usages_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabric_usages_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabric_usages_fabric_lot_id_brand_id_fkey'
            columns: ['fabric_lot_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fabric_lots'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'fabric_usages_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      fabrics: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          fabric_type_id: string
          id: string
          name: string
          short_code: string
          supplier_id: string
          unit: Database['public']['Enums']['fabric_unit']
          vendor_code: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          fabric_type_id: string
          id?: string
          name: string
          short_code: string
          supplier_id: string
          unit: Database['public']['Enums']['fabric_unit']
          vendor_code?: string | null
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          fabric_type_id?: string
          id?: string
          name?: string
          short_code?: string
          supplier_id?: string
          unit?: Database['public']['Enums']['fabric_unit']
          vendor_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'fabrics_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabrics_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fabrics_fabric_type_id_brand_id_fkey'
            columns: ['fabric_type_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fabric_types'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'fabrics_supplier_id_brand_id_fkey'
            columns: ['supplier_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'suppliers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      finishing_batch_items: {
        Row: {
          brand_id: string
          finishing_batch_id: string
          id: string
          product_item_id: string
          quantity: number
          received_quantity: number | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          finishing_batch_id: string
          id?: string
          product_item_id: string
          quantity: number
          received_quantity?: number | null
        }
        Update: {
          brand_id?: string
          finishing_batch_id?: string
          id?: string
          product_item_id?: string
          quantity?: number
          received_quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'finishing_batch_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_batch_items_finishing_batch_id_brand_id_fkey'
            columns: ['finishing_batch_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'finishing_batches'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_batch_items_product_item_id_brand_id_fkey'
            columns: ['product_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_items'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      finishing_batches: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          document_number: string
          id: string
          location_id: string
          note: string | null
          received_at: string | null
          received_by: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          id?: string
          location_id: string
          note?: string | null
          received_at?: string | null
          received_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          id?: string
          location_id?: string
          note?: string | null
          received_at?: string | null
          received_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'finishing_batches_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_batches_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_batches_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_batches_received_by_fkey'
            columns: ['received_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_batches_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      finishing_defects: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          found_on: string
          id: string
          note: string | null
          outcome: Database['public']['Enums']['inspection_outcome']
          product_item_id: string
          quantity: number
          reject_reason_id: string
          returned_by: string | null
          returned_on: string | null
          sewing_card_id: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          found_on: string
          id?: string
          note?: string | null
          outcome: Database['public']['Enums']['inspection_outcome']
          product_item_id: string
          quantity: number
          reject_reason_id: string
          returned_by?: string | null
          returned_on?: string | null
          sewing_card_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          found_on?: string
          id?: string
          note?: string | null
          outcome?: Database['public']['Enums']['inspection_outcome']
          product_item_id?: string
          quantity?: number
          reject_reason_id?: string
          returned_by?: string | null
          returned_on?: string | null
          sewing_card_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'finishing_defects_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_defects_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_defects_product_item_id_brand_id_fkey'
            columns: ['product_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_items'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_defects_reject_reason_id_brand_id_fkey'
            columns: ['reject_reason_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'reject_reasons'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_defects_returned_by_fkey'
            columns: ['returned_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_defects_sewing_card_id_brand_id_fkey'
            columns: ['sewing_card_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sewing_cards'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_defects_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      finishing_rates: {
        Row: {
          amount: number | null
          brand_id: string
          created_at: string
          created_by: string | null
          effective_from: string
          finishing_task_id: string
          id: string
          product_model_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          effective_from: string
          finishing_task_id: string
          id?: string
          product_model_id?: string | null
        }
        Update: {
          amount?: number | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          finishing_task_id?: string
          id?: string
          product_model_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'finishing_rates_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_rates_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_rates_finishing_task_id_brand_id_fkey'
            columns: ['finishing_task_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'finishing_tasks'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_rates_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      finishing_tasks: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          sort_order: number
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: 'finishing_tasks_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_tasks_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      finishing_work_logs: {
        Row: {
          brand_id: string
          corrected_on: string | null
          corrected_rate: number | null
          created_at: string
          created_by: string | null
          finishing_task_id: string
          id: string
          note: string | null
          product_model_id: string
          quantity: number
          rate: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          wage_payment_id: string | null
          worked_on: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          corrected_on?: string | null
          corrected_rate?: number | null
          created_at?: string
          created_by?: string | null
          finishing_task_id: string
          id?: string
          note?: string | null
          product_model_id: string
          quantity: number
          rate: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worked_on: string
          worker_id: string
        }
        Update: {
          brand_id?: string
          corrected_on?: string | null
          corrected_rate?: number | null
          created_at?: string
          created_by?: string | null
          finishing_task_id?: string
          id?: string
          note?: string | null
          product_model_id?: string
          quantity?: number
          rate?: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worked_on?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'finishing_work_logs_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_work_logs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_work_logs_finishing_task_id_brand_id_fkey'
            columns: ['finishing_task_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'finishing_tasks'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_work_logs_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_work_logs_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'finishing_work_logs_wage_payment_id_brand_id_fkey'
            columns: ['wage_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'wage_payments'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'finishing_work_logs_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      fiscal_periods: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          ends_on: string | null
          id: string
          name: string
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          id?: string
          name: string
          starts_on: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          id?: string
          name?: string
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: 'fiscal_periods_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fiscal_periods_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      fixed_cost_sheets: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          is_replaced: boolean
          rounding_step: number
          starts_on: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_replaced?: boolean
          rounding_step: number
          starts_on: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_replaced?: boolean
          rounding_step?: number
          starts_on?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'fixed_cost_sheets_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fixed_cost_sheets_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fixed_cost_sheets_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      fixed_costs: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          fixed_cost_sheet_id: string
          id: string
          location_id: string | null
          name: string
          sort_order: number
          yearly_pieces: number | null
          yearly_total: number | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          fixed_cost_sheet_id: string
          id?: string
          location_id?: string | null
          name: string
          sort_order: number
          yearly_pieces?: number | null
          yearly_total?: number | null
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          fixed_cost_sheet_id?: string
          id?: string
          location_id?: string | null
          name?: string
          sort_order?: number
          yearly_pieces?: number | null
          yearly_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'fixed_costs_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fixed_costs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fixed_costs_fixed_cost_sheet_id_brand_id_fkey'
            columns: ['fixed_cost_sheet_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fixed_cost_sheets'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'fixed_costs_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      form_drafts: {
        Row: {
          brand_id: string
          content: NonNullable<Json>
          created_at: string
          editing_at: string | null
          editing_by: string | null
          editing_key: string | null
          form_name: string
          id: string
          last_edited_by: string
          original: Json | null
          record_id: string | null
          session_content: NonNullable<Json>
          started_by: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          content: NonNullable<Json>
          created_at?: string
          editing_at?: string | null
          editing_by?: string | null
          editing_key?: string | null
          form_name: string
          id: string
          last_edited_by: string
          original?: Json | null
          record_id?: string | null
          session_content?: NonNullable<Json>
          started_by: string
          updated_at?: string
        }
        Update: {
          brand_id?: string
          content?: NonNullable<Json>
          created_at?: string
          editing_at?: string | null
          editing_by?: string | null
          editing_key?: string | null
          form_name?: string
          id?: string
          last_edited_by?: string
          original?: Json | null
          record_id?: string | null
          session_content?: NonNullable<Json>
          started_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'form_drafts_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'form_drafts_editing_by_fkey'
            columns: ['editing_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'form_drafts_last_edited_by_fkey'
            columns: ['last_edited_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'form_drafts_started_by_fkey'
            columns: ['started_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      inspection_items: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          inspection_id: string
          outcome: Database['public']['Enums']['inspection_outcome']
          quantity: number
          reject_reason_id: string | null
          sewing_card_item_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id: string
          outcome: Database['public']['Enums']['inspection_outcome']
          quantity: number
          reject_reason_id?: string | null
          sewing_card_item_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          inspection_id?: string
          outcome?: Database['public']['Enums']['inspection_outcome']
          quantity?: number
          reject_reason_id?: string | null
          sewing_card_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'inspection_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'inspection_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'inspection_items_inspection_id_brand_id_fkey'
            columns: ['inspection_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'inspections'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'inspection_items_reject_reason_id_brand_id_fkey'
            columns: ['reject_reason_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'reject_reasons'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'inspection_items_sewing_card_item_id_brand_id_fkey'
            columns: ['sewing_card_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sewing_card_items'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      inspections: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          inspected_on: string
          note: string | null
          round: number
          sewing_card_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          inspected_on: string
          note?: string | null
          round: number
          sewing_card_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          inspected_on?: string
          note?: string | null
          round?: number
          sewing_card_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'inspections_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'inspections_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'inspections_sewing_card_id_brand_id_fkey'
            columns: ['sewing_card_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sewing_cards'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'inspections_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      locations: {
        Row: {
          address: string | null
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: Database['public']['Enums']['location_kind']
          name: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database['public']['Enums']['location_kind']
          name: string
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database['public']['Enums']['location_kind']
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'locations_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'locations_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      order_return_items: {
        Row: {
          brand_id: string
          id: string
          order_return_id: string
          quantity: number
          sales_order_item_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          id?: string
          order_return_id: string
          quantity: number
          sales_order_item_id: string
        }
        Update: {
          brand_id?: string
          id?: string
          order_return_id?: string
          quantity?: number
          sales_order_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'order_return_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'order_return_items_order_return_id_brand_id_fkey'
            columns: ['order_return_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'order_returns'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'order_return_items_sales_order_item_id_brand_id_fkey'
            columns: ['sales_order_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sales_order_items'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      order_returns: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          document_number: string
          id: string
          location_id: string
          reason: string
          sales_order_id: string
          total: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          id?: string
          location_id: string
          reason: string
          sales_order_id: string
          total: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          id?: string
          location_id?: string
          reason?: string
          sales_order_id?: string
          total?: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'order_returns_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'order_returns_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'order_returns_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'order_returns_sales_order_id_brand_id_fkey'
            columns: ['sales_order_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sales_orders'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'order_returns_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      pay_adjustments: {
        Row: {
          addition_kind_id: string | null
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          deduction_kind_id: string | null
          direction: Database['public']['Enums']['pay_direction']
          id: string
          occurred_on: string
          reason: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          wage_payment_id: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          addition_kind_id?: string | null
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          deduction_kind_id?: string | null
          direction: Database['public']['Enums']['pay_direction']
          id?: string
          occurred_on: string
          reason: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worker_id: string
        }
        Update: {
          addition_kind_id?: string | null
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          deduction_kind_id?: string | null
          direction?: Database['public']['Enums']['pay_direction']
          id?: string
          occurred_on?: string
          reason?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'pay_adjustments_addition_kind_id_brand_id_fkey'
            columns: ['addition_kind_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'addition_kinds'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'pay_adjustments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'pay_adjustments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'pay_adjustments_deduction_kind_id_brand_id_fkey'
            columns: ['deduction_kind_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'deduction_kinds'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'pay_adjustments_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'pay_adjustments_wage_payment_id_brand_id_fkey'
            columns: ['wage_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'wage_payments'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'pay_adjustments_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      payable_payment_items: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          payable_id: string
          payable_payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          payable_id: string
          payable_payment_id: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          payable_id?: string
          payable_payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payable_payment_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payable_payment_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payable_payment_items_payable_id_brand_id_fkey'
            columns: ['payable_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'payables'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'payable_payment_items_payable_payment_id_brand_id_fkey'
            columns: ['payable_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'payable_payments'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      payable_payments: {
        Row: {
          amount: number
          brand_id: string
          cash_account_id: string
          created_at: string
          created_by: string | null
          document_number: string
          id: string
          note: string | null
          paid_on: string
          supplier_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          cash_account_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          id?: string
          note?: string | null
          paid_on: string
          supplier_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          brand_id?: string
          cash_account_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          id?: string
          note?: string | null
          paid_on?: string
          supplier_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'payable_payments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payable_payments_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'payable_payments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payable_payments_supplier_id_brand_id_fkey'
            columns: ['supplier_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'suppliers'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'payable_payments_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      payables: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          document_number: string
          due_date: string
          id: string
          incurred_on: string
          source_id: string | null
          source_type: Database['public']['Enums']['money_source'] | null
          supplier_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          due_date: string
          id?: string
          incurred_on: string
          source_id?: string | null
          source_type?: Database['public']['Enums']['money_source'] | null
          supplier_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          due_date?: string
          id?: string
          incurred_on?: string
          source_id?: string | null
          source_type?: Database['public']['Enums']['money_source'] | null
          supplier_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'payables_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payables_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payables_supplier_id_brand_id_fkey'
            columns: ['supplier_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'suppliers'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'payables_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      planned_repayments: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          exceeds_wage: boolean
          id: string
          pays_on: string
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          exceeds_wage?: boolean
          id?: string
          pays_on: string
          worker_id: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          exceeds_wage?: boolean
          id?: string
          pays_on?: string
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'planned_repayments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'planned_repayments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'planned_repayments_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      print_offsets: {
        Row: {
          brand_id: string
          id: string
          left_mm: number
          paper: Database['public']['Enums']['printed_paper']
          top_mm: number
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          id?: string
          left_mm: number
          paper: Database['public']['Enums']['printed_paper']
          top_mm: number
        }
        Update: {
          brand_id?: string
          id?: string
          left_mm?: number
          paper?: Database['public']['Enums']['printed_paper']
          top_mm?: number
        }
        Relationships: [
          {
            foreignKeyName: 'print_offsets_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
        ]
      }
      problem_reports: {
        Row: {
          app_version: string | null
          brand_id: string
          created_at: string
          created_by: string
          description: string
          device: string | null
          error_log_id: string | null
          id: string
          reporter_id: string | null
          screen: string | null
          source: Database['public']['Enums']['problem_report_source']
          status: Database['public']['Enums']['problem_report_status']
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          brand_id: string
          created_at?: string
          created_by?: string
          description: string
          device?: string | null
          error_log_id?: string | null
          id?: string
          reporter_id?: string | null
          screen?: string | null
          source?: Database['public']['Enums']['problem_report_source']
          status?: Database['public']['Enums']['problem_report_status']
        }
        Update: {
          app_version?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string
          description?: string
          device?: string | null
          error_log_id?: string | null
          id?: string
          reporter_id?: string | null
          screen?: string | null
          source?: Database['public']['Enums']['problem_report_source']
          status?: Database['public']['Enums']['problem_report_status']
        }
        Relationships: [
          {
            foreignKeyName: 'problem_reports_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'problem_reports_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'problem_reports_reporter_id_fkey'
            columns: ['reporter_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      product_items: {
        Row: {
          brand_id: string
          color_id: string | null
          created_at: string
          created_by: string | null
          fabric_colorway_id: string | null
          id: string
          is_dropped: boolean
          product_model_id: string
          size_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          color_id?: string | null
          created_at?: string
          created_by?: string | null
          fabric_colorway_id?: string | null
          id?: string
          is_dropped?: boolean
          product_model_id: string
          size_id: string
        }
        Update: {
          brand_id?: string
          color_id?: string | null
          created_at?: string
          created_by?: string | null
          fabric_colorway_id?: string | null
          id?: string
          is_dropped?: boolean
          product_model_id?: string
          size_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'product_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_items_color_id_brand_id_fkey'
            columns: ['color_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'colors'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'product_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_items_fabric_colorway_id_fkey'
            columns: ['fabric_colorway_id']
            isOneToOne: false
            referencedRelation: 'fabric_colorways'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_items_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'product_items_size_id_brand_id_fkey'
            columns: ['size_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sizes'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      product_minimums: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          minimum_quantity: number
          product_model_id: string
          size_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          minimum_quantity: number
          product_model_id: string
          size_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          minimum_quantity?: number
          product_model_id?: string
          size_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'product_minimums_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_minimums_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_minimums_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'product_minimums_size_id_brand_id_fkey'
            columns: ['size_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sizes'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      product_model_cost_items: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          for_pieces: number
          id: string
          name: string | null
          part: Database['public']['Enums']['cost_part']
          product_model_id: string
          quantity: number
          sort_order: number
          unit: Database['public']['Enums']['quantity_unit'] | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          for_pieces?: number
          id?: string
          name?: string | null
          part: Database['public']['Enums']['cost_part']
          product_model_id: string
          quantity?: number
          sort_order?: number
          unit?: Database['public']['Enums']['quantity_unit'] | null
          unit_price: number
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          for_pieces?: number
          id?: string
          name?: string | null
          part?: Database['public']['Enums']['cost_part']
          product_model_id?: string
          quantity?: number
          sort_order?: number
          unit?: Database['public']['Enums']['quantity_unit'] | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: 'product_model_cost_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_model_cost_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_model_cost_items_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      product_model_costs: {
        Row: {
          basis: Database['public']['Enums']['cost_basis']
          brand_id: string
          created_at: string
          created_by: string | null
          embroidery_cost: number
          id: string
          known_cost: number | null
          lining_cost: number
          note: string | null
          product_model_id: string
          without_finishing: boolean
          without_supplies: boolean
        }
        ComputedFields: never
        Insert: {
          basis?: Database['public']['Enums']['cost_basis']
          brand_id: string
          created_at?: string
          created_by?: string | null
          embroidery_cost?: number
          id?: string
          known_cost?: number | null
          lining_cost?: number
          note?: string | null
          product_model_id: string
          without_finishing?: boolean
          without_supplies?: boolean
        }
        Update: {
          basis?: Database['public']['Enums']['cost_basis']
          brand_id?: string
          created_at?: string
          created_by?: string | null
          embroidery_cost?: number
          id?: string
          known_cost?: number | null
          lining_cost?: number
          note?: string | null
          product_model_id?: string
          without_finishing?: boolean
          without_supplies?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'product_model_costs_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_model_costs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_model_costs_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      product_model_wages: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          level: Database['public']['Enums']['wage_level']
          own_wage: number | null
          product_model_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          level: Database['public']['Enums']['wage_level']
          own_wage?: number | null
          product_model_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          level?: Database['public']['Enums']['wage_level']
          own_wage?: number | null
          product_model_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'product_model_wages_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_model_wages_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_model_wages_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      product_models: {
        Row: {
          archived_at: string | null
          brand_id: string
          code: string
          created_at: string
          created_by: string | null
          cut_on: string
          cutter_id: string
          fiscal_period_id: string
          id: string
          is_counted_by_cards: boolean
          main_fabric_id: string
          note: string | null
          photo_path: string | null
          repeat_number: number
          sequence_number: number
          short_code: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          work_order_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          code: string
          created_at?: string
          created_by?: string | null
          cut_on: string
          cutter_id: string
          fiscal_period_id: string
          id?: string
          is_counted_by_cards?: boolean
          main_fabric_id: string
          note?: string | null
          photo_path?: string | null
          repeat_number?: number
          sequence_number: number
          short_code: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          work_order_id?: string | null
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          code?: string
          created_at?: string
          created_by?: string | null
          cut_on?: string
          cutter_id?: string
          fiscal_period_id?: string
          id?: string
          is_counted_by_cards?: boolean
          main_fabric_id?: string
          note?: string | null
          photo_path?: string | null
          repeat_number?: number
          sequence_number?: number
          short_code?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'product_models_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_models_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_models_cutter_id_brand_id_fkey'
            columns: ['cutter_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cutters'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'product_models_fiscal_period_id_brand_id_fkey'
            columns: ['fiscal_period_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fiscal_periods'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'product_models_main_fabric_id_brand_id_fkey'
            columns: ['main_fabric_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fabrics'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'product_models_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_models_work_order_id_brand_id_fkey'
            columns: ['work_order_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'work_orders'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      product_prices: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          price: number | null
          product_model_id: string
          size_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          price?: number | null
          product_model_id: string
          size_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          price?: number | null
          product_model_id?: string
          size_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'product_prices_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_prices_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'product_prices_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'product_prices_size_id_brand_id_fkey'
            columns: ['size_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sizes'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      purchases: {
        Row: {
          brand_id: string
          cash_account_id: string | null
          created_at: string
          created_by: string | null
          document_number: string
          due_date: string | null
          id: string
          kind: Database['public']['Enums']['purchase_kind']
          note: string | null
          payment: Database['public']['Enums']['purchase_payment']
          purchased_on: string
          supplier_id: string | null
          total_price: number | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          document_number: string
          due_date?: string | null
          id?: string
          kind: Database['public']['Enums']['purchase_kind']
          note?: string | null
          payment: Database['public']['Enums']['purchase_payment']
          purchased_on: string
          supplier_id?: string | null
          total_price?: number | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          document_number?: string
          due_date?: string | null
          id?: string
          kind?: Database['public']['Enums']['purchase_kind']
          note?: string | null
          payment?: Database['public']['Enums']['purchase_payment']
          purchased_on?: string
          supplier_id?: string | null
          total_price?: number | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'purchases_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'purchases_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'purchases_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'purchases_supplier_id_brand_id_fkey'
            columns: ['supplier_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'suppliers'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'purchases_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      reject_reasons: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          is_sewing_fault: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_sewing_fault: boolean
          name: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_sewing_fault?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'reject_reasons_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reject_reasons_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      resellers: {
        Row: {
          address: string | null
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          customer_id: string
          debt_limit: number | null
          id: string
          name: string
          phone: string | null
          region: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          customer_id: string
          debt_limit?: number | null
          id?: string
          name: string
          phone?: string | null
          region: string
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string
          debt_limit?: number | null
          id?: string
          name?: string
          phone?: string | null
          region?: string
        }
        Relationships: [
          {
            foreignKeyName: 'resellers_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'resellers_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'resellers_customer_id_brand_id_fkey'
            columns: ['customer_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'customers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      salary_adjustments: {
        Row: {
          addition_kind_id: string | null
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          deduction_kind_id: string | null
          direction: Database['public']['Enums']['pay_direction']
          id: string
          occurred_on: string
          reason: string
          salary_payment_id: string | null
          staff_salary_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          addition_kind_id?: string | null
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          deduction_kind_id?: string | null
          direction: Database['public']['Enums']['pay_direction']
          id?: string
          occurred_on: string
          reason: string
          salary_payment_id?: string | null
          staff_salary_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          addition_kind_id?: string | null
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          deduction_kind_id?: string | null
          direction?: Database['public']['Enums']['pay_direction']
          id?: string
          occurred_on?: string
          reason?: string
          salary_payment_id?: string | null
          staff_salary_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'salary_adjustments_addition_kind_id_brand_id_fkey'
            columns: ['addition_kind_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'addition_kinds'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'salary_adjustments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_adjustments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_adjustments_deduction_kind_id_brand_id_fkey'
            columns: ['deduction_kind_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'deduction_kinds'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'salary_adjustments_salary_payment_id_brand_id_fkey'
            columns: ['salary_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'salary_payments'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'salary_adjustments_staff_salary_id_brand_id_fkey'
            columns: ['staff_salary_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'staff_salaries'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'salary_adjustments_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      salary_components: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          ends_month: string | null
          id: string
          kind: Database['public']['Enums']['salary_line_kind']
          label: string | null
          staff_salary_id: string
          starts_month: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          ends_month?: string | null
          id?: string
          kind: Database['public']['Enums']['salary_line_kind']
          label?: string | null
          staff_salary_id: string
          starts_month: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          ends_month?: string | null
          id?: string
          kind?: Database['public']['Enums']['salary_line_kind']
          label?: string | null
          staff_salary_id?: string
          starts_month?: string
        }
        Relationships: [
          {
            foreignKeyName: 'salary_components_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_components_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_components_staff_salary_id_brand_id_fkey'
            columns: ['staff_salary_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'staff_salaries'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      salary_payment_lines: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: Database['public']['Enums']['salary_line_kind']
          label: string | null
          salary_payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database['public']['Enums']['salary_line_kind']
          label?: string | null
          salary_payment_id: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database['public']['Enums']['salary_line_kind']
          label?: string | null
          salary_payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'salary_payment_lines_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_payment_lines_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_payment_lines_salary_payment_id_brand_id_fkey'
            columns: ['salary_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'salary_payments'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      salary_payments: {
        Row: {
          additions: number
          allowances: number
          amount: number
          balance_after: number
          base: number
          brand_id: string
          cash_account_id: string | null
          created_at: string
          created_by: string | null
          deductions: number
          document_number: string
          fixed_deductions: number
          id: string
          month: string
          paid_on: string
          repayment: number
          staff_salary_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          additions: number
          allowances: number
          amount?: never
          balance_after: number
          base: number
          brand_id: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          deductions: number
          document_number: string
          fixed_deductions: number
          id?: string
          month: string
          paid_on: string
          repayment: number
          staff_salary_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          additions?: number
          allowances?: number
          amount?: never
          balance_after?: number
          base?: number
          brand_id?: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          deductions?: number
          document_number?: string
          fixed_deductions?: number
          id?: string
          month?: string
          paid_on?: string
          repayment?: number
          staff_salary_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'salary_payments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_payments_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'salary_payments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'salary_payments_staff_salary_id_brand_id_fkey'
            columns: ['staff_salary_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'staff_salaries'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'salary_payments_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      sale_items: {
        Row: {
          brand_id: string
          id: string
          line_number: number
          listed_price: number | null
          price: number
          product_item_id: string
          quantity: number
          sale_id: string
          unit: Database['public']['Enums']['sale_unit']
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          id?: string
          line_number: number
          listed_price?: number | null
          price: number
          product_item_id: string
          quantity: number
          sale_id: string
          unit: Database['public']['Enums']['sale_unit']
        }
        Update: {
          brand_id?: string
          id?: string
          line_number?: number
          listed_price?: number | null
          price?: number
          product_item_id?: string
          quantity?: number
          sale_id?: string
          unit?: Database['public']['Enums']['sale_unit']
        }
        Relationships: [
          {
            foreignKeyName: 'sale_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sale_items_product_item_id_brand_id_fkey'
            columns: ['product_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_items'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sale_items_sale_id_brand_id_fkey'
            columns: ['sale_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sales'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      sales: {
        Row: {
          brand_id: string
          cash_account_id: string
          cash_received: number | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_name: string | null
          discount: number
          document_number: string
          id: string
          location_id: string
          payment_method: Database['public']['Enums']['payment_method']
          subtotal: number
          total: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          cash_account_id: string
          cash_received?: number | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string | null
          discount?: number
          document_number: string
          id?: string
          location_id: string
          payment_method: Database['public']['Enums']['payment_method']
          subtotal: number
          total?: never
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          cash_account_id?: string
          cash_received?: number | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string | null
          discount?: number
          document_number?: string
          id?: string
          location_id?: string
          payment_method?: Database['public']['Enums']['payment_method']
          subtotal?: number
          total?: never
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sales_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_customer_id_brand_id_fkey'
            columns: ['customer_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'customers'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      sales_order_items: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          price: number
          product_item_id: string
          quantity: number
          sales_order_id: string
          unit: Database['public']['Enums']['sale_unit']
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          price: number
          product_item_id: string
          quantity: number
          sales_order_id: string
          unit: Database['public']['Enums']['sale_unit']
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          price?: number
          product_item_id?: string
          quantity?: number
          sales_order_id?: string
          unit?: Database['public']['Enums']['sale_unit']
        }
        Relationships: [
          {
            foreignKeyName: 'sales_order_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_order_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_order_items_product_item_id_brand_id_fkey'
            columns: ['product_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_items'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_order_items_sales_order_id_brand_id_fkey'
            columns: ['sales_order_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sales_orders'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      sales_order_payments: {
        Row: {
          amount: number
          brand_id: string
          cash_account_id: string | null
          created_at: string
          created_by: string | null
          credit_id: string | null
          id: string
          order_return_id: string | null
          paid_on: string
          sales_order_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          credit_id?: string | null
          id?: string
          order_return_id?: string | null
          paid_on: string
          sales_order_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          brand_id?: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          credit_id?: string | null
          id?: string
          order_return_id?: string | null
          paid_on?: string
          sales_order_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sales_order_payments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_order_payments_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_order_payments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_order_payments_order_return_id_brand_id_fkey'
            columns: ['order_return_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'order_returns'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_order_payments_sales_order_id_brand_id_fkey'
            columns: ['sales_order_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sales_orders'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_order_payments_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      sales_orders: {
        Row: {
          address: string | null
          allowed_at: string | null
          allowed_by: string | null
          allowed_total: number | null
          brand_id: string
          courier: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_name: string
          delivery_number: string | null
          discount: number
          document_number: string
          id: string
          kind: Database['public']['Enums']['sales_order_kind']
          location_id: string
          note: string | null
          ordered_on: string
          packed_at: string | null
          packed_by: string | null
          phone: string | null
          received_at: string | null
          received_by: string | null
          region: string | null
          reseller_id: string | null
          sent_at: string | null
          sent_by: string | null
          shipping_fee: number
          tracking_number: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          allowed_at?: string | null
          allowed_by?: string | null
          allowed_total?: number | null
          brand_id: string
          courier?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name: string
          delivery_number?: string | null
          discount?: number
          document_number: string
          id?: string
          kind: Database['public']['Enums']['sales_order_kind']
          location_id: string
          note?: string | null
          ordered_on: string
          packed_at?: string | null
          packed_by?: string | null
          phone?: string | null
          received_at?: string | null
          received_by?: string | null
          region?: string | null
          reseller_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          shipping_fee?: number
          tracking_number?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          address?: string | null
          allowed_at?: string | null
          allowed_by?: string | null
          allowed_total?: number | null
          brand_id?: string
          courier?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string
          delivery_number?: string | null
          discount?: number
          document_number?: string
          id?: string
          kind?: Database['public']['Enums']['sales_order_kind']
          location_id?: string
          note?: string | null
          ordered_on?: string
          packed_at?: string | null
          packed_by?: string | null
          phone?: string | null
          received_at?: string | null
          received_by?: string | null
          region?: string | null
          reseller_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          shipping_fee?: number
          tracking_number?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sales_orders_allowed_by_fkey'
            columns: ['allowed_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_orders_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_orders_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_orders_customer_id_brand_id_fkey'
            columns: ['customer_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'customers'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_orders_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_orders_packed_by_fkey'
            columns: ['packed_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_orders_received_by_fkey'
            columns: ['received_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_orders_reseller_id_brand_id_fkey'
            columns: ['reseller_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'resellers'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_orders_sent_by_fkey'
            columns: ['sent_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_orders_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      sales_return_items: {
        Row: {
          brand_id: string
          id: string
          quantity: number
          sale_item_id: string
          sales_return_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          id?: string
          quantity: number
          sale_item_id: string
          sales_return_id: string
        }
        Update: {
          brand_id?: string
          id?: string
          quantity?: number
          sale_item_id?: string
          sales_return_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'sales_return_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_return_items_sale_item_id_brand_id_fkey'
            columns: ['sale_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sale_items'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_return_items_sales_return_id_brand_id_fkey'
            columns: ['sales_return_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sales_returns'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      sales_returns: {
        Row: {
          brand_id: string
          cash_account_id: string
          created_at: string
          created_by: string | null
          document_number: string
          id: string
          location_id: string
          reason: string | null
          refund_method: Database['public']['Enums']['payment_method']
          sale_id: string
          total: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          cash_account_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          id?: string
          location_id: string
          reason?: string | null
          refund_method: Database['public']['Enums']['payment_method']
          sale_id: string
          total: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          cash_account_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          id?: string
          location_id?: string
          reason?: string | null
          refund_method?: Database['public']['Enums']['payment_method']
          sale_id?: string
          total?: number
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sales_returns_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_returns_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_returns_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sales_returns_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_returns_sale_id_brand_id_fkey'
            columns: ['sale_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sales'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sales_returns_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      sewing_card_items: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          cutting_result_id: string
          id: string
          quantity: number
          sewing_card_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          cutting_result_id: string
          id?: string
          quantity: number
          sewing_card_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          cutting_result_id?: string
          id?: string
          quantity?: number
          sewing_card_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'sewing_card_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sewing_card_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sewing_card_items_cutting_result_id_brand_id_fkey'
            columns: ['cutting_result_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cutting_results'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sewing_card_items_sewing_card_id_brand_id_fkey'
            columns: ['sewing_card_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sewing_cards'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      sewing_cards: {
        Row: {
          brand_id: string
          card_batch_id: string | null
          completed_on: string | null
          corrected_on: string | null
          corrected_rate: number | null
          created_at: string
          created_by: string | null
          handed_in_at: string | null
          handed_in_by: string | null
          handed_in_on: string | null
          id: string
          incomplete_note: string | null
          is_incomplete: boolean
          is_past: boolean
          number: string
          pays_on: string | null
          print_count: number
          product_model_id: string
          sewing_workshop_id: string | null
          size_id: string
          taken_on: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          wage_payment_id: string | null
          wage_rate: number
          worker_id: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          card_batch_id?: string | null
          completed_on?: string | null
          corrected_on?: string | null
          corrected_rate?: number | null
          created_at?: string
          created_by?: string | null
          handed_in_at?: string | null
          handed_in_by?: string | null
          handed_in_on?: string | null
          id?: string
          incomplete_note?: string | null
          is_incomplete?: boolean
          is_past?: boolean
          number: string
          pays_on?: string | null
          print_count?: number
          product_model_id: string
          sewing_workshop_id?: string | null
          size_id: string
          taken_on: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          wage_rate: number
          worker_id?: string | null
        }
        Update: {
          brand_id?: string
          card_batch_id?: string | null
          completed_on?: string | null
          corrected_on?: string | null
          corrected_rate?: number | null
          created_at?: string
          created_by?: string | null
          handed_in_at?: string | null
          handed_in_by?: string | null
          handed_in_on?: string | null
          id?: string
          incomplete_note?: string | null
          is_incomplete?: boolean
          is_past?: boolean
          number?: string
          pays_on?: string | null
          print_count?: number
          product_model_id?: string
          sewing_workshop_id?: string | null
          size_id?: string
          taken_on?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          wage_payment_id?: string | null
          wage_rate?: number
          worker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sewing_cards_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sewing_cards_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sewing_cards_handed_in_by_fkey'
            columns: ['handed_in_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sewing_cards_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sewing_cards_sewing_workshop_id_brand_id_fkey'
            columns: ['sewing_workshop_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sewing_workshops'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sewing_cards_size_id_brand_id_fkey'
            columns: ['size_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sizes'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sewing_cards_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sewing_cards_wage_payment_id_brand_id_fkey'
            columns: ['wage_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'wage_payments'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'sewing_cards_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      sewing_workshops: {
        Row: {
          archived_at: string | null
          brand_id: string
          code: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          note: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          note?: string | null
          phone?: string | null
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          note?: string | null
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'sewing_workshops_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sewing_workshops_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      sizes: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          sort_order: number
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: 'sizes_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'sizes_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      staff: {
        Row: {
          avatar_path: string | null
          birth_date: string | null
          company_id: string
          created_at: string
          full_name: string | null
          id: string
          must_change_password: boolean
          password_reset_at: string | null
          phone: string | null
          status: Database['public']['Enums']['staff_status']
          user_id: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          birth_date?: string | null
          company_id: string
          created_at?: string
          full_name?: string | null
          id?: string
          must_change_password?: boolean
          password_reset_at?: string | null
          phone?: string | null
          status?: Database['public']['Enums']['staff_status']
          user_id?: string | null
          username: string
        }
        Update: {
          avatar_path?: string | null
          birth_date?: string | null
          company_id?: string
          created_at?: string
          full_name?: string | null
          id?: string
          must_change_password?: boolean
          password_reset_at?: string | null
          phone?: string | null
          status?: Database['public']['Enums']['staff_status']
          user_id?: string | null
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: 'staff_company_id_fkey'
            columns: ['company_id']
            isOneToOne: false
            referencedRelation: 'companies'
            referencedColumns: ['id']
          },
        ]
      }
      staff_brand_roles: {
        Row: {
          brand_id: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          role: Database['public']['Enums']['staff_role']
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          role: Database['public']['Enums']['staff_role']
          staff_id: string
        }
        Update: {
          brand_id?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database['public']['Enums']['staff_role']
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'staff_brand_roles_brand_id_company_id_fkey'
            columns: ['brand_id', 'company_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id', 'company_id']
          },
          {
            foreignKeyName: 'staff_brand_roles_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'staff_brand_roles_staff_id_company_id_fkey'
            columns: ['staff_id', 'company_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id', 'company_id']
          },
        ]
      }
      staff_locations: {
        Row: {
          brand_id: string
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          location_id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          location_id: string
          staff_id: string
        }
        Update: {
          brand_id?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          location_id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'staff_locations_brand_id_company_id_fkey'
            columns: ['brand_id', 'company_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id', 'company_id']
          },
          {
            foreignKeyName: 'staff_locations_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'staff_locations_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'staff_locations_staff_id_company_id_fkey'
            columns: ['staff_id', 'company_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id', 'company_id']
          },
        ]
      }
      staff_permissions: {
        Row: {
          brand_id: string
          company_id: string
          granted_at: string
          granted_by: string | null
          id: string
          permission: Database['public']['Enums']['staff_permission']
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          company_id: string
          granted_at?: string
          granted_by?: string | null
          id?: string
          permission: Database['public']['Enums']['staff_permission']
          staff_id: string
        }
        Update: {
          brand_id?: string
          company_id?: string
          granted_at?: string
          granted_by?: string | null
          id?: string
          permission?: Database['public']['Enums']['staff_permission']
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'staff_permissions_brand_id_company_id_fkey'
            columns: ['brand_id', 'company_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id', 'company_id']
          },
          {
            foreignKeyName: 'staff_permissions_granted_by_fkey'
            columns: ['granted_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'staff_permissions_staff_id_company_id_fkey'
            columns: ['staff_id', 'company_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id', 'company_id']
          },
        ]
      }
      staff_salaries: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          staff_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'staff_salaries_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'staff_salaries_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'staff_salaries_staff_id_fkey'
            columns: ['staff_id']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      standard_costs: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          quantity: number
          sort_order: number
          starts_on: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          quantity: number
          sort_order?: number
          starts_on: string
          unit_price: number
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          quantity?: number
          sort_order?: number
          starts_on?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: 'standard_costs_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'standard_costs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      stock_count_items: {
        Row: {
          brand_id: string
          counted_at: string
          counted_by: string | null
          counted_quantity: number
          id: string
          product_item_id: string
          reason: Database['public']['Enums']['stock_difference_reason'] | null
          reason_note: string | null
          stock_count_id: string
          system_quantity: number
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          counted_at?: string
          counted_by?: string | null
          counted_quantity: number
          id?: string
          product_item_id: string
          reason?: Database['public']['Enums']['stock_difference_reason'] | null
          reason_note?: string | null
          stock_count_id: string
          system_quantity: number
        }
        Update: {
          brand_id?: string
          counted_at?: string
          counted_by?: string | null
          counted_quantity?: number
          id?: string
          product_item_id?: string
          reason?: Database['public']['Enums']['stock_difference_reason'] | null
          reason_note?: string | null
          stock_count_id?: string
          system_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: 'stock_count_items_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_count_items_counted_by_fkey'
            columns: ['counted_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_count_items_product_item_id_brand_id_fkey'
            columns: ['product_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_items'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'stock_count_items_stock_count_id_brand_id_fkey'
            columns: ['stock_count_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'stock_counts'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      stock_counts: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          document_number: string
          finished_at: string | null
          finished_by: string | null
          id: string
          location_id: string
          note: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          document_number: string
          finished_at?: string | null
          finished_by?: string | null
          id?: string
          location_id: string
          note?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string
          finished_at?: string | null
          finished_by?: string | null
          id?: string
          location_id?: string
          note?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'stock_counts_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_counts_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_counts_finished_by_fkey'
            columns: ['finished_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_counts_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'stock_counts_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      stock_movements: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          document_number: string | null
          id: string
          location_id: string
          product_item_id: string
          quantity: number
          reversed_movement_id: string | null
          source_id: string
          source_type: Database['public']['Enums']['stock_source']
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          id?: string
          location_id: string
          product_item_id: string
          quantity: number
          reversed_movement_id?: string | null
          source_id: string
          source_type: Database['public']['Enums']['stock_source']
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          id?: string
          location_id?: string
          product_item_id?: string
          quantity?: number
          reversed_movement_id?: string | null
          source_id?: string
          source_type?: Database['public']['Enums']['stock_source']
        }
        Relationships: [
          {
            foreignKeyName: 'stock_movements_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_movements_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_movements_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'stock_movements_product_item_id_brand_id_fkey'
            columns: ['product_item_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_items'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'stock_movements_reversed_movement_id_brand_id_fkey'
            columns: ['reversed_movement_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'stock_movements'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      stock_openings: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          location_id: string
          note: string | null
          product_model_id: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          location_id: string
          note?: string | null
          product_model_id: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          location_id?: string
          note?: string | null
          product_model_id?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'stock_openings_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_openings_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'stock_openings_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'stock_openings_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'stock_openings_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      store_accounts: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          location_id: string
          qris_account_id: string | null
          transfer_account_id: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          location_id: string
          qris_account_id?: string | null
          transfer_account_id?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          location_id?: string
          qris_account_id?: string | null
          transfer_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'store_accounts_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'store_accounts_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'store_accounts_location_id_brand_id_fkey'
            columns: ['location_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'locations'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'store_accounts_qris_account_id_brand_id_fkey'
            columns: ['qris_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'store_accounts_transfer_account_id_brand_id_fkey'
            columns: ['transfer_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'suppliers_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'suppliers_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      supplies: {
        Row: {
          archived_at: string | null
          brand_id: string
          code: string | null
          created_at: string
          created_by: string | null
          id: string
          minimum_quantity: number | null
          name: string
          supply_type_id: string
          unit: Database['public']['Enums']['supply_unit']
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          code?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          minimum_quantity?: number | null
          name: string
          supply_type_id: string
          unit: Database['public']['Enums']['supply_unit']
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          code?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          minimum_quantity?: number | null
          name?: string
          supply_type_id?: string
          unit?: Database['public']['Enums']['supply_unit']
        }
        Relationships: [
          {
            foreignKeyName: 'supplies_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supplies_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supplies_supply_type_id_brand_id_fkey'
            columns: ['supply_type_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'supply_types'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      supply_lots: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          purchase_id: string
          quantity: number
          supply_id: string
          total_price: number | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          purchase_id: string
          quantity: number
          supply_id: string
          total_price?: number | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          purchase_id?: string
          quantity?: number
          supply_id?: string
          total_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'supply_lots_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supply_lots_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supply_lots_purchase_id_brand_id_fkey'
            columns: ['purchase_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'purchases'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'supply_lots_supply_id_brand_id_fkey'
            columns: ['supply_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'supplies'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      supply_types: {
        Row: {
          archived_at: string | null
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'supply_types_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supply_types_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      supply_usage_lots: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          quantity: number
          supply_lot_id: string
          supply_usage_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          quantity: number
          supply_lot_id: string
          supply_usage_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          quantity?: number
          supply_lot_id?: string
          supply_usage_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'supply_usage_lots_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supply_usage_lots_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supply_usage_lots_supply_lot_id_brand_id_fkey'
            columns: ['supply_lot_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'supply_lots'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'supply_usage_lots_supply_usage_id_brand_id_fkey'
            columns: ['supply_usage_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'supply_usages'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      supply_usages: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          product_model_id: string
          quantity: number
          supply_id: string
          used_on: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          product_model_id: string
          quantity: number
          supply_id: string
          used_on: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          product_model_id?: string
          quantity?: number
          supply_id?: string
          used_on?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'supply_usages_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supply_usages_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'supply_usages_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'supply_usages_supply_id_brand_id_fkey'
            columns: ['supply_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'supplies'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'supply_usages_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      wage_corrections: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          finishing_work_log_id: string | null
          id: string
          product_model_id: string
          sewing_card_id: string | null
          wage_payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          finishing_work_log_id?: string | null
          id?: string
          product_model_id: string
          sewing_card_id?: string | null
          wage_payment_id: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          finishing_work_log_id?: string | null
          id?: string
          product_model_id?: string
          sewing_card_id?: string | null
          wage_payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wage_corrections_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_corrections_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_corrections_finishing_work_log_id_fkey'
            columns: ['finishing_work_log_id']
            isOneToOne: false
            referencedRelation: 'finishing_work_logs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_corrections_product_model_id_brand_id_fkey'
            columns: ['product_model_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'product_models'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'wage_corrections_sewing_card_id_fkey'
            columns: ['sewing_card_id']
            isOneToOne: false
            referencedRelation: 'sewing_cards'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_corrections_wage_payment_id_brand_id_fkey'
            columns: ['wage_payment_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'wage_payments'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      wage_payments: {
        Row: {
          account_holder: string | null
          account_kind: Database['public']['Enums']['payment_account_kind'] | null
          account_number: string | null
          account_provider: string | null
          additions: number
          balance_after: number
          brand_id: string
          cash_account_id: string | null
          created_at: string
          created_by: string | null
          cutting_wage: number
          deductions: number
          document_number: string
          finishing_wage: number
          id: string
          new_advances: number
          paid_at: string | null
          paid_by: string | null
          paid_on: string | null
          pays_on: string
          repayment: number
          sewing_wage: number
          transfer_amount: number
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          account_holder?: string | null
          account_kind?: Database['public']['Enums']['payment_account_kind'] | null
          account_number?: string | null
          account_provider?: string | null
          additions: number
          balance_after: number
          brand_id: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          cutting_wage?: number
          deductions: number
          document_number: string
          finishing_wage?: number
          id?: string
          new_advances: number
          paid_at?: string | null
          paid_by?: string | null
          paid_on?: string | null
          pays_on: string
          repayment: number
          sewing_wage: number
          transfer_amount?: never
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          worker_id: string
        }
        Update: {
          account_holder?: string | null
          account_kind?: Database['public']['Enums']['payment_account_kind'] | null
          account_number?: string | null
          account_provider?: string | null
          additions?: number
          balance_after?: number
          brand_id?: string
          cash_account_id?: string | null
          created_at?: string
          created_by?: string | null
          cutting_wage?: number
          deductions?: number
          document_number?: string
          finishing_wage?: number
          id?: string
          new_advances?: number
          paid_at?: string | null
          paid_by?: string | null
          paid_on?: string | null
          pays_on?: string
          repayment?: number
          sewing_wage?: number
          transfer_amount?: never
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wage_payments_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_payments_cash_account_id_brand_id_fkey'
            columns: ['cash_account_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cash_accounts'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'wage_payments_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_payments_paid_by_fkey'
            columns: ['paid_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_payments_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_payments_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      wage_rates: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          created_by: string | null
          effective_from: string
          id: string
          level: Database['public']['Enums']['wage_level']
          sewing_workshop_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          created_by?: string | null
          effective_from: string
          id?: string
          level: Database['public']['Enums']['wage_level']
          sewing_workshop_id?: string | null
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          level?: Database['public']['Enums']['wage_level']
          sewing_workshop_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'wage_rates_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_rates_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'wage_rates_sewing_workshop_id_brand_id_fkey'
            columns: ['sewing_workshop_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sewing_workshops'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      work_order_combinations: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          fabric_id: string
          id: string
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          fabric_id: string
          id?: string
          work_order_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          fabric_id?: string
          id?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'work_order_combinations_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_order_combinations_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_order_combinations_fabric_id_brand_id_fkey'
            columns: ['fabric_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fabrics'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'work_order_combinations_work_order_id_brand_id_fkey'
            columns: ['work_order_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'work_orders'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      work_order_sizes: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          size_id: string
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          size_id: string
          work_order_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          size_id?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'work_order_sizes_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_order_sizes_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_order_sizes_size_id_brand_id_fkey'
            columns: ['size_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'sizes'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'work_order_sizes_work_order_id_brand_id_fkey'
            columns: ['work_order_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'work_orders'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      work_order_wages: {
        Row: {
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          level: Database['public']['Enums']['wage_level']
          own_wage: number | null
          work_order_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          level: Database['public']['Enums']['wage_level']
          own_wage?: number | null
          work_order_id: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          level?: Database['public']['Enums']['wage_level']
          own_wage?: number | null
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'work_order_wages_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_order_wages_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_order_wages_work_order_id_brand_id_fkey'
            columns: ['work_order_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'work_orders'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      work_orders: {
        Row: {
          brand_id: string
          change_note: string | null
          code: string
          created_at: string
          created_by: string | null
          cutter_id: string
          fiscal_period_id: string
          id: string
          main_fabric_id: string
          note: string | null
          ordered_on: string
          pattern_code: string | null
          photo_path: string | null
          repeat_number: number
          sequence_number: number
          short_code: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          change_note?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          cutter_id: string
          fiscal_period_id: string
          id?: string
          main_fabric_id: string
          note?: string | null
          ordered_on: string
          pattern_code?: string | null
          photo_path?: string | null
          repeat_number?: number
          sequence_number: number
          short_code: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          brand_id?: string
          change_note?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          cutter_id?: string
          fiscal_period_id?: string
          id?: string
          main_fabric_id?: string
          note?: string | null
          ordered_on?: string
          pattern_code?: string | null
          photo_path?: string | null
          repeat_number?: number
          sequence_number?: number
          short_code?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'work_orders_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_orders_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'work_orders_cutter_id_brand_id_fkey'
            columns: ['cutter_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'cutters'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'work_orders_fiscal_period_id_brand_id_fkey'
            columns: ['fiscal_period_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fiscal_periods'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'work_orders_main_fabric_id_brand_id_fkey'
            columns: ['main_fabric_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'fabrics'
            referencedColumns: ['id', 'brand_id']
          },
          {
            foreignKeyName: 'work_orders_voided_by_fkey'
            columns: ['voided_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
      worker_payment_accounts: {
        Row: {
          account_holder: string
          account_number: string
          brand_id: string
          created_at: string
          created_by: string | null
          id: string
          kind: Database['public']['Enums']['payment_account_kind']
          provider: string
          replaced_at: string | null
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          account_holder: string
          account_number: string
          brand_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database['public']['Enums']['payment_account_kind']
          provider: string
          replaced_at?: string | null
          worker_id: string
        }
        Update: {
          account_holder?: string
          account_number?: string
          brand_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database['public']['Enums']['payment_account_kind']
          provider?: string
          replaced_at?: string | null
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'worker_payment_accounts_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'worker_payment_accounts_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'worker_payment_accounts_worker_id_brand_id_fkey'
            columns: ['worker_id', 'brand_id']
            isOneToOne: false
            referencedRelation: 'workers'
            referencedColumns: ['id', 'brand_id']
          },
        ]
      }
      workers: {
        Row: {
          archived_at: string | null
          brand_id: string
          code: string
          created_at: string
          created_by: string | null
          does_cutting: boolean
          does_finishing: boolean
          does_sewing: boolean
          id: string
          makes_samples: boolean
          name: string
          note: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand_id: string
          code: string
          created_at?: string
          created_by?: string | null
          does_cutting?: boolean
          does_finishing?: boolean
          does_sewing?: boolean
          id?: string
          makes_samples?: boolean
          name: string
          note?: string | null
          phone?: string | null
        }
        Update: {
          archived_at?: string | null
          brand_id?: string
          code?: string
          created_at?: string
          created_by?: string | null
          does_cutting?: boolean
          does_finishing?: boolean
          does_sewing?: boolean
          id?: string
          makes_samples?: boolean
          name?: string
          note?: string | null
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'workers_brand_id_fkey'
            columns: ['brand_id']
            isOneToOne: false
            referencedRelation: 'brands'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'workers_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'staff'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_old_sample_photo: {
        Args: { photo_id: string; work_order_id: string }
        Returns: undefined
      }
      add_pending_staff: {
        Args: { brand_subdomain: string; user_id: string; username: string }
        Returns: undefined
      }
      add_staff: {
        Args: {
          brand_id: string
          location_ids?: string[]
          permissions?: Database['public']['Enums']['staff_permission'][]
          roles: Database['public']['Enums']['staff_role'][]
          user_id: string
          username: string
        }
        Returns: string
      }
      allow_over_debt_limit: { Args: { sales_order_id: string }; Returns: undefined }
      approve_password_request: {
        Args: { code: string; request_id: string }
        Returns: string
      }
      approve_staff: {
        Args: {
          brand_id: string
          location_ids?: string[]
          permissions?: Database['public']['Enums']['staff_permission'][]
          roles: Database['public']['Enums']['staff_role'][]
          staff_id: string
        }
        Returns: undefined
      }
      begin_daily_summary: { Args: { summary_key: string }; Returns: Json }
      begin_password_request: {
        Args: { ip_address: string; username: string }
        Returns: {
          allowed: boolean
          code: string
          token: string
        }[]
      }
      begin_push: { Args: { push_key: string }; Returns: Json }
      begin_sign_in: {
        Args: { ip_address: string; username: string }
        Returns: {
          allowed: boolean
          email: string
        }[]
      }
      begin_sign_up: {
        Args: { brand_subdomain: string; ip_address: string; username: string }
        Returns: Database['public']['Enums']['sign_up_answer']
      }
      buy_supplies: {
        Args: {
          brand_id: string
          cash_account_id?: string
          draft_id?: string
          due_date?: string
          editing_key?: string
          lines: Json
          new_supplies?: Json
          note?: string
          payment: Database['public']['Enums']['purchase_payment']
          purchase_id: string
          purchased_on: string
          supplier_id: string
        }
        Returns: string
      }
      can_edit_prices: { Args: { brand_id: string }; Returns: boolean }
      cancel_cutting_rates: {
        Args: { brand_id: string; effective_from: string }
        Returns: undefined
      }
      cancel_finishing_rate: { Args: { finishing_rate_id: string }; Returns: undefined }
      cancel_wage_rates: {
        Args: { brand_id: string; effective_from: string; sewing_workshop_id?: string }
        Returns: undefined
      }
      check_cash_closing: { Args: { cash_closing_id: string }; Returns: undefined }
      check_password_request: {
        Args: { token: string }
        Returns: Database['public']['Enums']['password_request_status']
      }
      check_photo_ticket: { Args: { ticket: string }; Returns: boolean }
      close_drawer: {
        Args: {
          brand_id: string
          cash_closing_id: string
          counted_amount: number
          draft_id?: string
          editing_key?: string
          location_id: string
          note?: string
          recorded_amount: number
        }
        Returns: undefined
      }
      close_fiscal_period: { Args: { fiscal_period_id: string }; Returns: undefined }
      close_payroll: {
        Args: { brand_id: string; pays_on: string; worker_ids?: string[] }
        Returns: number
      }
      close_staff: { Args: { reason?: string; staff_id: string }; Returns: undefined }
      complete_sewing_card: { Args: { sewing_card_id: string }; Returns: undefined }
      copy_product_costs: { Args: { from_id: string; to_ids: string[] }; Returns: number }
      copy_product_details: {
        Args: { from_product_model_id: string; product_model_id: string }
        Returns: undefined
      }
      correct_cutting: {
        Args: {
          cut_on: string
          draft_id?: string
          editing_key?: string
          note?: string
          own_rate?: number
          product_model_id: string
          reason: string
          results: Json
          spreads?: number
          usages: Json
        }
        Returns: undefined
      }
      correct_cutting_rates: {
        Args: {
          brand_id: string
          effective_from: string
          new_start: string
          rates: Json
          reason: string
        }
        Returns: undefined
      }
      correct_doubleco_advance: {
        Args: {
          amount: number
          cash_account_id: string
          cash_advance_movement_id: string
          note: string
          occurred_on: string
          reason: string
        }
        Returns: undefined
      }
      correct_doubleco_card: {
        Args: {
          quantity: number
          reason: string
          sewing_card_id: string
          sewing_workshop_id: string
          worker_id: string
        }
        Returns: undefined
      }
      correct_finishing_rate: {
        Args: {
          amount: number
          finishing_rate_id: string
          new_start: string
          reason: string
        }
        Returns: undefined
      }
      correct_opening_payable: {
        Args: {
          amount: number
          document_number: string
          due_date: string
          payable_id: string
          reason: string
        }
        Returns: undefined
      }
      correct_past_model: {
        Args: {
          cut_on: string
          cutter_id: string
          draft_id?: string
          editing_key?: string
          main_fabric_id: string
          note?: string
          product_model_id: string
          sequence_number: number
        }
        Returns: undefined
      }
      correct_purchase: {
        Args: {
          draft_id?: string
          due_date?: string
          editing_key?: string
          lines: Json
          note?: string
          purchase_id: string
          reason: string
          supplier_id?: string
        }
        Returns: undefined
      }
      correct_sewing_card: {
        Args: { colors: Json; reason: string; sewing_card_id: string }
        Returns: undefined
      }
      correct_wage_rates: {
        Args: {
          brand_id: string
          easy: number
          effective_from: string
          hard: number
          medium: number
          new_start: string
          reason: string
          sewing_workshop_id?: string
        }
        Returns: undefined
      }
      count_goods_in_transit: { Args: { product_model_id: string }; Returns: number }
      count_production_stages: {
        Args: { brand_id: string }
        Returns: {
          models: number
          pieces: number
          stage: Database['public']['Enums']['production_stage']
        }[]
      }
      count_unpriced_cuts: {
        Args: { brand_id: string; pays_on: string }
        Returns: {
          without_rate: number
          without_spreads: number
        }[]
      }
      count_unread_notifications: { Args: { brand_id: string }; Returns: number }
      decide_deduction: {
        Args: {
          decision: Database['public']['Enums']['deduction_decision']
          deduction_proposal_id: string
          note?: string
        }
        Returns: undefined
      }
      discard_draft: { Args: { draft_id: string; editing_key: string }; Returns: string }
      end_password_requests: { Args: { user_id: string }; Returns: undefined }
      find_cards_to_hand_in: {
        Args: { brand_id: string; number_end: string }
        Returns: {
          id: string
          is_handed_in: boolean
          is_open: boolean
          maker_code: string
          maker_name: string
          model_code: string
          number: string
          remaining: number
          size_name: string
          status: Database['public']['Enums']['sewing_card_status']
        }[]
      }
      find_customers: {
        Args: { brand_id: string; typed: string }
        Returns: {
          address: string
          id: string
          name: string
          phone: string
          phone_ending: string
          regions: string[]
        }[]
      }
      find_cutting_rates: {
        Args: { brand_id: string; day: string }
        Returns: {
          amount: number
          spreads: number
        }[]
      }
      find_similar_workers: {
        Args: {
          account_number?: string
          brand_id: string
          name?: string
          worker_id?: string
        }
        Returns: {
          id: string
          resemblance: Database['public']['Enums']['worker_resemblance']
          worker_code: string
          worker_name: string
        }[]
      }
      finish_daily_summary: { Args: { until: string }; Returns: undefined }
      finish_password_change: { Args: { user_id: string }; Returns: undefined }
      finish_push: {
        Args: { gone_ids: string[]; push_key: string; sent_ids: string[] }
        Returns: undefined
      }
      finish_sign_in: {
        Args: { ip_address: string; username: string }
        Returns: undefined
      }
      finish_stock_count: {
        Args: {
          draft_id?: string
          editing_key?: string
          reasons: Json
          stock_count_id: string
        }
        Returns: undefined
      }
      get_card_inspection: {
        Args: { sewing_card_id: string }
        Returns: {
          items: Json
          rounds: Json
        }[]
      }
      get_cash_advance: {
        Args: { brand_id: string; worker_id: string }
        Returns: {
          balance: number
          worker_code: string
          worker_name: string
        }[]
      }
      get_cash_balances: {
        Args: { brand_id: string; from_day: string; until_day: string }
        Returns: {
          archived_at: string
          cash_account_id: string
          closing: number
          has_opening_balance: boolean
          kind: Database['public']['Enums']['cash_account_kind']
          money_in: number
          money_out: number
          moved: number
          name: string
          opened: number
          opening: number
        }[]
      }
      get_cash_by_category: {
        Args: {
          brand_id: string
          from_day: string
          only_account_id?: string
          until_day: string
        }
        Returns: {
          cash_category_id: string
          is_business_expense: boolean
          money_in: number
          money_out: number
          name: string
        }[]
      }
      get_cash_closing: {
        Args: { cash_closing_id: string }
        Returns: {
          account_name: string
          can_check: boolean
          can_void: boolean
          cash_sales: number
          checked_at: string
          checked_by_name: string
          counted_amount: number
          created_at: string
          created_by_name: string
          difference: number
          document_number: string
          id: string
          location_name: string
          note: string
          opening_amount: number
          others: number
          own_void_until: string
          qris: number
          recorded_amount: number
          refunds: number
          status: Database['public']['Enums']['cash_closing_status']
          transfers: number
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_cash_days: {
        Args: {
          brand_id: string
          from_day: string
          only_account_id?: string
          until_day: string
        }
        Returns: {
          closing: number
          day: string
          money_in: number
          money_out: number
        }[]
      }
      get_cash_entry: {
        Args: { cash_entry_id: string }
        Returns: {
          amount: number
          can_void: boolean
          cash_account_id: string
          cash_account_name: string
          category_name: string
          created_at: string
          created_by_name: string
          document_number: string
          fee: number
          id: string
          kind: Database['public']['Enums']['cash_entry_kind']
          note: string
          occurred_on: string
          own_void_until: string
          to_account_id: string
          to_account_name: string
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_cost_sheet: { Args: { brand_id: string }; Returns: Json }
      get_customer: {
        Args: { customer_id: string }
        Returns: {
          address: string
          archived_at: string
          created_at: string
          created_by_name: string
          first_bought_on: string
          id: string
          last_bought_on: string
          merged_entries: Json
          name: string
          phone: string
          purchases: number
          resellers: Json
          returned: number
          total: number
          unpaid: number
        }[]
      }
      get_cutting: { Args: { product_model_id: string }; Returns: Json }
      get_daily_summary: {
        Args: { brand_id: string; day: string }
        Returns: {
          amount: number
          line: Database['public']['Enums']['daily_summary_line']
          part: Database['public']['Enums']['daily_summary_part']
          quantity: number
        }[]
      }
      get_delivery_note: {
        Args: { delivery_note_id: string }
        Returns: {
          can_receive: boolean
          can_settle: boolean
          can_undo_receipt: boolean
          can_void: boolean
          created_at: string
          created_by_name: string
          document_number: string
          from_name: string
          id: string
          models: Json
          note: string
          own_undo_until: string
          own_void_until: string
          quantity: number
          received_at: string
          received_by_name: string
          status: Database['public']['Enums']['delivery_status']
          to_address: string
          to_name: string
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_doubleco_card: { Args: { brand_id: string; number: string }; Returns: Json }
      get_doubleco_order: { Args: { order_id: string }; Returns: Json }
      get_fabric_capital: {
        Args: { brand_id: string; fabric_id?: string }
        Returns: {
          total: number
          unpriced: number
          unused: number
          used: number
        }[]
      }
      get_fabric_stock: {
        Args: { fabric_id: string }
        Returns: {
          archived_at: string
          code: string
          color_name: string
          colorway_id: string
          highest_price: number
          is_unpriced: boolean
          lowest_price: number
          remaining: number
        }[]
      }
      get_finishing_batch: {
        Args: { finishing_batch_id: string }
        Returns: {
          brand_id: string
          can_receive: boolean
          can_void: boolean
          created_at: string
          created_by_name: string
          document_number: string
          id: string
          items: Json
          location_name: string
          note: string
          own_void_until: string
          received_at: string
          received_by_name: string
          status: Database['public']['Enums']['finishing_batch_status']
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_finishing_model: {
        Args: { product_model_id: string }
        Returns: {
          arrived: number
          brand_id: string
          code: string
          cut: number
          cut_on: string
          id: string
          in_repair: number
          items: Json
          on_its_way: number
          period_name: string
          photo_path: string
          received: number
          rejected: number
          remaining: number
          tasks: Json
        }[]
      }
      get_fixed_costs: {
        Args: { brand_id: string; fixed_cost_sheet_id?: string }
        Returns: {
          changed_final_count: number
          created_at: string
          created_by_name: string
          ends_on: string
          id: string
          lines: Json
          model_count: number
          production_total: number
          rounding_step: number
          starts_on: string
          status: Database['public']['Enums']['fixed_cost_sheet_status']
          stores: Json
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_key_numbers: {
        Args: { brand_id: string }
        Returns: {
          cash: number
          low_goods: number
          low_supplies: number
          profit_this_month: number
          sales_today: number
        }[]
      }
      get_last_fabric_purchase: {
        Args: { brand_id: string; fabric_id: string }
        Returns: {
          cash_account_id: string
          payment: Database['public']['Enums']['purchase_payment']
          supplier_id: string
          unit_price: number
        }[]
      }
      get_last_supply_purchase: {
        Args: { brand_id: string; supply_id: string }
        Returns: {
          cash_account_id: string
          payment: Database['public']['Enums']['purchase_payment']
          supplier_id: string
        }[]
      }
      get_model_to_sew: {
        Args: { product_model_id: string }
        Returns: {
          at_sewers: number
          code: string
          cut_on: string
          handed_in: number
          id: string
          own_wage: number
          pieces: number
          sizes: Json
          wage_level: Database['public']['Enums']['wage_level']
        }[]
      }
      get_notification: {
        Args: { brand_id: string; notification_id: string }
        Returns: {
          id: string
          kind: Database['public']['Enums']['notification_kind']
          person_name: string
          source_id: string
          summary_day: string
        }[]
      }
      get_opening_payable: {
        Args: { payable_id: string }
        Returns: {
          amount: number
          can_void: boolean
          created_at: string
          created_by_name: string
          document_number: string
          due_date: string
          id: string
          incurred_on: string
          own_void_until: string
          paid: number
          payments: Json
          remaining: number
          supplier_id: string
          supplier_name: string
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_opening_sheet: { Args: { brand_id: string }; Returns: Json }
      get_opening_stock: {
        Args: { stock_opening_id: string }
        Returns: {
          can_void: boolean
          created_at: string
          created_by_name: string
          id: string
          lines: Json
          location_name: string
          model_code: string
          note: string
          own_void_until: string
          period_name: string
          product_model_id: string
          quantity: number
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_order_return: {
        Args: { order_return_id: string }
        Returns: {
          can_void: boolean
          created_at: string
          created_by_name: string
          customer_name: string
          document_number: string
          id: string
          lines: Json
          location_name: string
          order_number: string
          own_void_until: string
          reason: string
          refund_account_name: string
          refunded: number
          sales_order_id: string
          total: number
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_payable_payment: {
        Args: { payable_payment_id: string }
        Returns: {
          amount: number
          can_void: boolean
          cash_account_name: string
          created_at: string
          created_by_name: string
          document_number: string
          id: string
          items: Json
          note: string
          own_void_until: string
          paid_on: string
          supplier_id: string
          supplier_name: string
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_payable_totals: {
        Args: { brand_id: string }
        Returns: {
          due_soon: number
          late: number
          remaining: number
        }[]
      }
      get_price_list: { Args: { brand_id: string }; Returns: Json }
      get_problem_report: {
        Args: { report_id: string }
        Returns: {
          app_version: string
          created_at: string
          description: string
          device: string
          has_error: boolean
          id: string
          recorded_by_name: string
          reporter_name: string
          screen: string
          source: Database['public']['Enums']['problem_report_source']
          status: Database['public']['Enums']['problem_report_status']
        }[]
      }
      get_product: {
        Args: { product_model_id: string }
        Returns: {
          archived_at: string
          can_edit_photo: boolean
          can_edit_prices: boolean
          code: string
          cut_on: string
          id: string
          main_fabric_name: string
          period_name: string
          photo_path: string
          prices: Json
          voided_at: string
        }[]
      }
      get_product_costs: {
        Args: { product_model_id: string }
        Returns: {
          code: string
          cost_so_far: number
          cutting_cost: number
          cutting_rate: number
          cutting_spreads: number
          embroidery_cost: number
          fabric_cost: number
          finishing_cost: number
          finishing_tasks: Json
          fixed_cost: number
          fixed_costs: Json
          gaps: Database['public']['Enums']['cost_gap'][]
          items: Json
          lining_cost: number
          main_fabric: Json
          other_cost: number
          passed: number
          pieces: number
          production_cost: number
          records: Json
          reject_loss: number
          reject_reasons: Json
          rejected: number
          sewing_cost: number
          status: Database['public']['Enums']['cost_status']
          store_costs: Json
          supply_cost: number
          total_cost: number
          typed: Json
          unit_cost: number
          unpriced: number
        }[]
      }
      get_product_minimums: {
        Args: { product_model_id: string }
        Returns: {
          is_low: boolean
          minimum_quantity: number
          quantity: number
          size_id: string
          size_name: string
        }[]
      }
      get_product_model: {
        Args: { product_model_id: string }
        Returns: {
          archived_at: string
          can_correct: boolean
          can_void: boolean
          code: string
          created_at: string
          created_by_name: string
          cut_on: string
          cutter_name: string
          id: string
          main_fabric_name: string
          note: string
          own_void_until: string
          period_name: string
          pieces: number
          results: Json
          usages: Json
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_product_model_cost: {
        Args: { product_model_id: string }
        Returns: {
          fabric_cost: number
          pieces: number
          supply_cost: number
          total_cost: number
          unit_cost: number
        }[]
      }
      get_product_stock: {
        Args: { product_model_id: string }
        Returns: {
          code: string
          id: string
          main_fabric_name: string
          period_name: string
          places: Json
          quantity: number
          set_count: number
        }[]
      }
      get_production_journey: {
        Args: { product_model_id: string }
        Returns: {
          moved_at: string
          moved_by: string
          pieces: number
          stage: Database['public']['Enums']['production_stage']
        }[]
      }
      get_production_receipt: {
        Args: { product_model_id: string }
        Returns: {
          code: string
          cut_on: string
          cutter_name: string
          fabric_names: string
          sizes: Json
        }[]
      }
      get_purchase: {
        Args: { purchase_id: string }
        Returns: {
          can_correct: boolean
          can_price: boolean
          can_void: boolean
          cash_account_name: string
          created_at: string
          created_by_name: string
          document_number: string
          due_date: string
          id: string
          kind: Database['public']['Enums']['purchase_kind']
          lines: Json
          note: string
          own_void_until: string
          payment: Database['public']['Enums']['purchase_payment']
          purchased_on: string
          supplier_id: string
          supplier_name: string
          total_price: number
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_purchase_debt: {
        Args: { purchase_id: string }
        Returns: {
          amount: number
          due_date: string
          id: string
          paid: number
          payments: Json
          remaining: number
          supplier_id: string
        }[]
      }
      get_push_key: { Args: Record<PropertyKey, never>; Returns: string }
      get_report: {
        Args: {
          after_id?: string
          brand_id: string
          counted_by: Database['public']['Enums']['report_grouping']
          from_day?: string
          of_id?: string
          only_place_ids?: string[]
          page_size?: number
          report: Database['public']['Enums']['report_kind']
          search?: string
          sort?: string
          until_day?: string
        }
        Returns: {
          amounts: Json
          day: string
          detail: string
          id: string
          name: string
          record_id: string
          record_kind: string
          tag: string
          totals: Json
        }[]
      }
      get_reseller_debt: {
        Args: { reseller_id: string }
        Returns: {
          can_change_limit: boolean
          credit: number
          debt: number
          debt_limit: number
          unpaid: number
        }[]
      }
      get_salary_month: {
        Args: { brand_id: string }
        Returns: {
          due_on: string
          month: string
          pay_day: number
        }[]
      }
      get_salary_payment: {
        Args: { salary_payment_id: string }
        Returns: {
          additions: number
          allowances: number
          amount: number
          balance_after: number
          base: number
          cash_account_name: string
          created_at: string
          created_by_name: string
          deductions: number
          document_number: string
          fixed_deductions: number
          id: string
          lines: Json
          month: string
          paid_on: string
          repayment: number
          staff_id: string
          staff_name: string
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_sale: {
        Args: { sale_id: string }
        Returns: {
          account_name: string
          can_return: boolean
          can_void: boolean
          cash_received: number
          change: number
          created_at: string
          created_by_name: string
          customer_name: string
          discount: number
          document_number: string
          id: string
          lines: Json
          location_address: string
          location_id: string
          location_name: string
          own_void_until: string
          payment_method: Database['public']['Enums']['payment_method']
          returns: Json
          status: Database['public']['Enums']['sale_status']
          subtotal: number
          total: number
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_sales_order: {
        Args: { sales_order_id: string }
        Returns: {
          address: string
          allowed_at: string
          allowed_by_name: string
          can_allow: boolean
          can_change: boolean
          can_return: boolean
          can_take_back: boolean
          can_void: boolean
          courier: string
          created_at: string
          created_by_name: string
          credit: number
          customer_name: string
          debt_if_sent: number
          debt_limit: number
          delivery_number: string
          discount: number
          document_number: string
          goods_price: number
          id: string
          is_over_limit: boolean
          kind: Database['public']['Enums']['sales_order_kind']
          lines: Json
          location_id: string
          location_name: string
          models: Json
          note: string
          ordered_on: string
          own_take_back_until: string
          own_void_until: string
          packed_at: string
          packed_by_name: string
          paid: number
          payment_status: Database['public']['Enums']['order_payment_status']
          payments: Json
          phone: string
          quantity: number
          received_at: string
          received_by_name: string
          region: string
          reseller_id: string
          returned_price: number
          returned_quantity: number
          returns: Json
          sent_at: string
          sent_by_name: string
          shipping_fee: number
          status: Database['public']['Enums']['sales_order_status']
          total_price: number
          tracking_number: string
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_sales_return: {
        Args: { sales_return_id: string }
        Returns: {
          account_name: string
          can_void: boolean
          created_at: string
          created_by_name: string
          customer_name: string
          document_number: string
          id: string
          lines: Json
          location_address: string
          location_id: string
          location_name: string
          own_void_until: string
          reason: string
          refund_method: Database['public']['Enums']['payment_method']
          sale_id: string
          sale_number: string
          total: number
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_sewing_card: {
        Args: { sewing_card_id: string }
        Returns: {
          colors: Json
          completed_on: string
          created_at: string
          created_by_name: string
          cutter_name: string
          handed_in_at: string
          handed_in_by_name: string
          handed_in_on: string
          id: string
          incomplete_note: string
          maker_code: string
          maker_name: string
          model_code: string
          number: string
          print_count: number
          product_model_id: string
          quantity: number
          sewing_workshop_id: string
          size_name: string
          status: Database['public']['Enums']['sewing_card_status']
          taken_on: string
          void_reason: string
          voided_at: string
          voided_by_name: string
          wage_level: Database['public']['Enums']['wage_level']
          wage_rate: number
          worker_id: string
        }[]
      }
      get_staff: {
        Args: { brand_id: string; staff_id: string }
        Returns: {
          can_change_access: boolean
          can_change_status: boolean
          can_give_permissions: boolean
          can_set_password: boolean
          created_at: string
          full_name: string
          id: string
          is_developer: boolean
          is_owner: boolean
          location_ids: string[]
          permissions: Database['public']['Enums']['staff_permission'][]
          phone: string
          roles: Database['public']['Enums']['staff_role'][]
          status: Database['public']['Enums']['staff_status']
          username: string
        }[]
      }
      get_staff_salary: {
        Args: { brand_id: string; staff_id: string }
        Returns: {
          balance: number
          is_closed: boolean
          next_change: string
          staff_name: string
          staff_salary_id: string
        }[]
      }
      get_standard_costs: { Args: { brand_id: string }; Returns: Json }
      get_stock_count: {
        Args: { stock_count_id: string }
        Returns: {
          can_count: boolean
          can_finish: boolean
          can_void: boolean
          created_at: string
          created_by_name: string
          document_number: string
          finished_at: string
          finished_by_name: string
          id: string
          location_id: string
          location_name: string
          models: Json
          note: string
          own_void_until: string
          status: Database['public']['Enums']['stock_count_status']
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_supply_stock: {
        Args: { supply_id: string }
        Returns: {
          level: Database['public']['Enums']['supply_level']
          remaining: number
        }[]
      }
      get_wage_payment: {
        Args: { wage_payment_id: string }
        Returns: {
          account_holder: string
          account_number: string
          account_provider: string
          additions: number
          balance_after: number
          brand_id: string
          cash_account_name: string
          created_at: string
          created_by_name: string
          cutting_wage: number
          deductions: number
          document_number: string
          finishing_wage: number
          id: string
          new_advances: number
          paid_by_name: string
          paid_on: string
          pays_on: string
          repayment: number
          sewing_wage: number
          transfer_amount: number
          void_reason: string
          voided_at: string
          voided_by_name: string
          worker_code: string
          worker_id: string
          worker_name: string
        }[]
      }
      get_work_order: {
        Args: { work_order_id: string }
        Returns: {
          change_note: string
          code: string
          combinations: Json
          created_at: string
          created_by_name: string
          cutter_id: string
          cutter_name: string
          id: string
          main_fabric_id: string
          main_fabric_name: string
          note: string
          ordered_on: string
          own_short_code: string
          pattern_code: string
          period_name: string
          photo_path: string
          product_model_id: string
          sizes: Json
          status: Database['public']['Enums']['work_order_status']
          void_reason: string
          voided_at: string
          voided_by_name: string
        }[]
      }
      get_worker_sheet: { Args: { brand_id: string }; Returns: Json }
      hand_in_sewing_card: {
        Args: {
          handed_in_on: string
          incomplete_note?: string
          is_incomplete?: boolean
          sewing_card_id: string
          sewing_workshop_id: string
          worker_id: string
        }
        Returns: undefined
      }
      hand_over_finished_goods: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          finishing_batch_id: string
          location_id: string
          note?: string
          pieces: Json
        }
        Returns: undefined
      }
      issue_cards_for_models: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          models: Json
          taken_on: string
        }
        Returns: string
      }
      issue_sewing_cards: {
        Args: {
          cards: Json
          draft_id?: string
          editing_key?: string
          product_model_id: string
          taken_on: string
          wage_level: Database['public']['Enums']['wage_level']
        }
        Returns: {
          id: string
          number: string
        }[]
      }
      keep_push_device: { Args: { endpoint: string }; Returns: boolean }
      leave_draft: {
        Args: { content?: Json; draft_id: string; editing_key: string }
        Returns: string
      }
      list_adjustment_people: {
        Args: { brand_id: string; of_staff: boolean }
        Returns: {
          id: string
          is_recorder: boolean
          name: string
        }[]
      }
      list_cards_to_inspect: {
        Args: {
          after_id?: string
          brand_id: string
          handed_in_from?: string
          handed_in_until?: string
          only_in_repair?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          handed_in_on: string
          id: string
          is_in_repair: boolean
          maker_code: string
          maker_name: string
          model_code: string
          number: string
          remaining: number
          size_name: string
        }[]
      }
      list_cash_accounts: {
        Args: {
          after_id?: string
          brand_id: string
          only_kinds?: Database['public']['Enums']['cash_account_kind'][]
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['cash_account_sort']
        }
        Returns: {
          archived_at: string
          balance: number
          id: string
          kind: Database['public']['Enums']['cash_account_kind']
          location_name: string
          name: string
        }[]
      }
      list_cash_advance_movements: {
        Args: {
          after_id?: string
          brand_id: string
          occurred_from?: string
          occurred_until?: string
          only_kinds?: Database['public']['Enums']['cash_advance_kind'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
          worker_id: string
        }
        Returns: {
          amount: number
          balance: number
          cash_account_name: string
          document_number: string
          id: string
          kind: Database['public']['Enums']['cash_advance_kind']
          note: string
          occurred_on: string
          recorded_by_name: string
          slip_number: string
          void_reason: string
          voided_at: string
          wage_payment_id: string
        }[]
      }
      list_cash_advances: {
        Args: {
          after_id?: string
          brand_id: string
          moved_from?: string
          moved_until?: string
          only_statuses?: Database['public']['Enums']['cash_advance_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['cash_advance_sort']
        }
        Returns: {
          balance: number
          last_moved_on: string
          worker_code: string
          worker_id: string
          worker_name: string
        }[]
      }
      list_cash_categories: {
        Args: {
          after_id?: string
          brand_id: string
          only_business_expenses?: boolean
          only_kinds?: Database['public']['Enums']['cash_category_kind'][]
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['cash_category_sort']
        }
        Returns: {
          archived_at: string
          id: string
          is_automatic: boolean
          is_business_expense: boolean
          kind: Database['public']['Enums']['cash_category_kind']
          name: string
        }[]
      }
      list_cash_closings: {
        Args: {
          after_id?: string
          brand_id: string
          closed_from?: string
          closed_until?: string
          only_location_ids?: string[]
          only_staff_ids?: string[]
          only_statuses?: Database['public']['Enums']['cash_closing_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['cash_closing_sort']
        }
        Returns: {
          counted_amount: number
          created_at: string
          created_by_name: string
          difference: number
          document_number: string
          id: string
          location_name: string
          note: string
          recorded_amount: number
          status: Database['public']['Enums']['cash_closing_status']
        }[]
      }
      list_cash_movements: {
        Args: {
          after_id?: string
          brand_id: string
          occurred_from?: string
          occurred_until?: string
          only_account_ids?: string[]
          only_category_ids?: string[]
          only_kinds?: Database['public']['Enums']['cash_category_kind'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
        }
        Returns: {
          amount: number
          balance: number
          cash_account_id: string
          cash_account_name: string
          category_name: string
          description: string
          document_number: string
          id: string
          is_reversal: boolean
          is_reversed: boolean
          kind: Database['public']['Enums']['cash_category_kind']
          occurred_on: string
          other_account_name: string
          record_id: string
          recorded_by_name: string
          source_type: Database['public']['Enums']['money_source']
        }[]
      }
      list_cash_transfers: {
        Args: {
          after_id?: string
          brand_id: string
          occurred_from?: string
          occurred_until?: string
          only_from_ids?: string[]
          only_statuses?: Database['public']['Enums']['purchase_status'][]
          only_to_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
        }
        Returns: {
          amount: number
          document_number: string
          fee: number
          from_account_name: string
          id: string
          note: string
          occurred_on: string
          to_account_name: string
          voided_at: string
        }[]
      }
      list_cost_names: { Args: { brand_id: string }; Returns: Json }
      list_customer_purchases: {
        Args: {
          after_id?: string
          bought_from?: string
          bought_until?: string
          customer_id: string
          only_kinds?: Database['public']['Enums']['customer_purchase_kind'][]
          only_statuses?: Database['public']['Enums']['transaction_status'][]
          only_unpaid?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['customer_purchase_sort']
        }
        Returns: {
          amount: number
          document_number: string
          happened_on: string
          id: string
          kind: Database['public']['Enums']['customer_purchase_kind']
          location_name: string
          order_status: Database['public']['Enums']['sales_order_status']
          pieces: number
          unpaid: number
          voided_at: string
        }[]
      }
      list_customers: {
        Args: {
          after_id?: string
          brand_id: string
          only_channels?: Database['public']['Enums']['customer_channel'][]
          only_regions?: string[]
          only_statuses?: Database['public']['Enums']['master_status'][]
          only_unpaid?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['customer_sort']
        }
        Returns: {
          address: string
          archived_at: string
          channels: Database['public']['Enums']['customer_channel'][]
          id: string
          last_bought_on: string
          name: string
          phone: string
          purchases: number
          regions: string[]
          total: number
          unpaid: number
        }[]
      }
      list_cuts_without_spreads: {
        Args: { brand_id: string }
        Returns: {
          code: string
          cut_on: string
          cutter_name: string
          id: string
          pieces: number
        }[]
      }
      list_cutters: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['name_sort']
        }
        Returns: {
          archived_at: string
          id: string
          initials: string
          name: string
        }[]
      }
      list_cutting_rates: {
        Args: { brand_id: string }
        Returns: {
          effective_from: string
          rates: Json
          status: Database['public']['Enums']['wage_rate_status']
        }[]
      }
      list_deductions: {
        Args: {
          after_id?: string
          brand_id: string
          inspected_from?: string
          inspected_until?: string
          only_decisions?: Database['public']['Enums']['deduction_decision'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
        }
        Returns: {
          amount: number
          card_number: string
          decided_by_name: string
          decision: Database['public']['Enums']['deduction_decision']
          id: string
          inspected_on: string
          model_code: string
          note: string
          quantity: number
          reasons: string
          sewing_card_id: string
          size_name: string
          worker_code: string
          worker_name: string
        }[]
      }
      list_delivery_notes: {
        Args: {
          after_id?: string
          brand_id: string
          only_from_ids?: string[]
          only_statuses?: Database['public']['Enums']['delivery_status'][]
          only_to_ids?: string[]
          page_size?: number
          search?: string
          sent_from?: string
          sent_until?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          created_at: string
          created_by_name: string
          document_number: string
          from_name: string
          id: string
          quantity: number
          status: Database['public']['Enums']['delivery_status']
          to_name: string
        }[]
      }
      list_doubleco_advances: { Args: { brand_id: string }; Returns: Json }
      list_doubleco_cards: {
        Args: {
          brand_id: string
          handed_in_on?: string
          numbers?: string[]
          only_to_inspect?: boolean
          order_id?: string
          page?: number
          page_size?: number
          search?: string
          status?: string
          worker_id?: string
        }
        Returns: Json
      }
      list_doubleco_orders: {
        Args: {
          brand_id: string
          cutter_id?: string
          fabric_id?: string
          level?: Database['public']['Enums']['wage_level']
          page?: number
          page_size?: number
          search?: string
          sort?: string
          status?: string
        }
        Returns: Json
      }
      list_doubleco_pay_items: {
        Args: { brand_id: string; pays_on: string }
        Returns: Json
      }
      list_drafts: {
        Args: { brand_id: string; only_form?: string }
        Returns: {
          editing_by_name: string
          form_name: string
          id: string
          is_own: boolean
          last_edited_by_name: string
          record_id: string
          started_by_name: string
          updated_at: string
        }[]
      }
      list_fabric_lots: {
        Args: {
          after_id?: string
          brand_id: string
          only_fabric_id?: string
          only_payments?: Database['public']['Enums']['purchase_payment'][]
          only_statuses?: Database['public']['Enums']['purchase_status'][]
          only_stock?: Database['public']['Enums']['stock_level'][]
          only_supplier_ids?: string[]
          only_unpriced?: boolean
          page_size?: number
          purchased_from?: string
          purchased_until?: string
          search?: string
          sort?: Database['public']['Enums']['purchase_sort']
        }
        Returns: {
          code: string
          colorway_name: string
          fabric_name: string
          id: string
          is_unpriced: boolean
          payment: Database['public']['Enums']['purchase_payment']
          price_per_unit: number
          purchase_id: string
          purchased_on: string
          quantity: number
          remaining: number
          supplier_name: string
          total_price: number
          unit: Database['public']['Enums']['fabric_unit']
          voided_at: string
        }[]
      }
      list_fabrics: {
        Args: {
          after_id?: string
          brand_id: string
          only_color_ids?: string[]
          only_statuses?: Database['public']['Enums']['master_status'][]
          only_stock?: Database['public']['Enums']['stock_level'][]
          only_supplier_ids?: string[]
          only_type_ids?: string[]
          only_units?: Database['public']['Enums']['fabric_unit'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['fabric_sort']
        }
        Returns: {
          archived_at: string
          colors: Json
          id: string
          last_price: number
          last_purchased_on: string
          name: string
          remaining: number
          short_code: string
          supplier_name: string
          type_name: string
          unit: Database['public']['Enums']['fabric_unit']
          unused_capital: number
          vendor_code: string
        }[]
      }
      list_finishing_batches: {
        Args: {
          after_id?: string
          brand_id: string
          only_location_ids?: string[]
          only_model_id?: string
          only_statuses?: Database['public']['Enums']['finishing_batch_status'][]
          page_size?: number
          search?: string
          sent_from?: string
          sent_until?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          created_at: string
          created_by_name: string
          document_number: string
          id: string
          location_name: string
          model_codes: string
          quantity: number
          received_quantity: number
          status: Database['public']['Enums']['finishing_batch_status']
        }[]
      }
      list_finishing_cards: {
        Args: { product_model_id: string }
        Returns: {
          maker_code: string
          maker_name: string
          number: string
          product_item_id: string
          quantity: number
          sewing_card_id: string
        }[]
      }
      list_finishing_defects: {
        Args: {
          after_id?: string
          brand_id: string
          found_from?: string
          found_until?: string
          only_model_id?: string
          only_reason_ids?: string[]
          only_size_ids?: string[]
          only_statuses?: Database['public']['Enums']['finishing_defect_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['finishing_defect_sort']
        }
        Returns: {
          card_number: string
          color_name: string
          found_on: string
          id: string
          is_sewing_fault: boolean
          maker_name: string
          model_code: string
          note: string
          product_model_id: string
          quantity: number
          reason_name: string
          recorded_by_name: string
          returned_on: string
          size_name: string
          status: Database['public']['Enums']['finishing_defect_status']
          void_reason: string
        }[]
      }
      list_finishing_models: {
        Args: {
          after_id?: string
          arrived_from?: string
          arrived_until?: string
          brand_id: string
          only_stages?: Database['public']['Enums']['finishing_stage'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          arrived: number
          code: string
          id: string
          in_repair: number
          last_arrived_on: string
          main_fabric_name: string
          on_its_way: number
          period_label: string
          photo_path: string
          received: number
          rejected: number
          remaining: number
          stage: Database['public']['Enums']['finishing_stage']
          tasks: Json
        }[]
      }
      list_finishing_rates: {
        Args: {
          after_id?: string
          brand_id: string
          only_model_id?: string
          only_scopes?: Database['public']['Enums']['finishing_rate_scope'][]
          only_task_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
          with_past?: boolean
        }
        Returns: {
          amount: number
          effective_from: string
          finishing_task_id: string
          id: string
          is_past: boolean
          is_upcoming: boolean
          model_code: string
          product_model_id: string
          task_name: string
        }[]
      }
      list_finishing_tasks: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['size_sort']
        }
        Returns: {
          amount: number
          archived_at: string
          id: string
          name: string
        }[]
      }
      list_finishing_work: {
        Args: {
          after_id?: string
          brand_id: string
          only_model_id?: string
          only_statuses?: Database['public']['Enums']['finishing_work_status'][]
          only_task_ids?: string[]
          only_worker_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['quantity_sort']
          worked_from?: string
          worked_until?: string
        }
        Returns: {
          amount: number
          id: string
          model_code: string
          note: string
          product_model_id: string
          quantity: number
          rate: number
          recorded_by_name: string
          slip_number: string
          status: Database['public']['Enums']['finishing_work_status']
          task_name: string
          void_reason: string
          worked_on: string
          worker_code: string
          worker_id: string
          worker_name: string
        }[]
      }
      list_finishing_workers: {
        Args: {
          after_id?: string
          brand_id: string
          only_unpaid?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
        }
        Returns: {
          can_work: boolean
          code: string
          id: string
          last_worked_on: string
          name: string
          unpaid_pieces: number
          unpaid_wage: number
        }[]
      }
      list_fiscal_periods: {
        Args: { brand_id: string }
        Returns: {
          can_reopen: boolean
          codes: number
          ends_on: string
          id: string
          name: string
          next_name: string
          starts_on: string
          uncut_orders: number
        }[]
      }
      list_fixed_cost_sheets: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['fixed_cost_sheet_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['history_sort']
        }
        Returns: {
          created_by_name: string
          ends_on: string
          id: string
          names: string
          production_total: number
          starts_on: string
          status: Database['public']['Enums']['fixed_cost_sheet_status']
          store_total: number
        }[]
      }
      list_history: {
        Args: {
          after_id?: string
          brand_id: string
          changed_from?: string
          changed_until?: string
          only_actions?: Database['public']['Enums']['audit_action'][]
          only_givers?: string[]
          only_parts?: Database['public']['Enums']['history_part'][]
          only_staff?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['history_sort']
        }
        Returns: {
          device: string
          entries: Json
          entry_count: number
          id: string
          names: Json
          occurred_at: string
          permission_granted_at: string
          permission_granted_by: string
          reason: string
          staff_name: string
        }[]
      }
      list_history_entries: {
        Args: {
          after_order?: number
          brand_id: string
          page_size?: number
          save_id: string
        }
        Returns: {
          entries: Json
          names: Json
        }[]
      }
      list_history_people: {
        Args: { brand_id: string }
        Returns: {
          gave_permission: boolean
          id: string
          made_changes: boolean
          name: string
        }[]
      }
      list_locations: {
        Args: {
          after_id?: string
          brand_id: string
          only_kinds?: Database['public']['Enums']['location_kind'][]
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['location_sort']
        }
        Returns: {
          address: string
          archived_at: string
          id: string
          kind: Database['public']['Enums']['location_kind']
          name: string
        }[]
      }
      list_missing_sample_photos: {
        Args: { brand_id: string }
        Returns: {
          code: string
          file_name: string
          work_order_id: string
        }[]
      }
      list_model_items: {
        Args: { location_id?: string; product_model_id: string }
        Returns: {
          color_id: string
          color_name: string
          colorway_id: string
          id: string
          quantity: number
          size_id: string
          size_name: string
        }[]
      }
      list_models_for_supplies: {
        Args: { brand_id: string }
        Returns: {
          code: string
          cut_on: string
          has_supplies: boolean
          id: string
          pieces: number
        }[]
      }
      list_models_to_card: {
        Args: { brand_id: string }
        Returns: {
          code: string
          cut_on: string
          id: string
          is_waiting: boolean
          sizes: Json
          wage_level: Database['public']['Enums']['wage_level']
        }[]
      }
      list_models_to_sew: {
        Args: {
          after_id?: string
          brand_id: string
          only_uncarded?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          at_sewers: number
          code: string
          cut_on: string
          handed_in: number
          id: string
          pieces: number
          uncarded: number
        }[]
      }
      list_moved_cards: {
        Args: { brand_id: string }
        Returns: {
          cards: number
          pays_on: string
        }[]
      }
      list_names: {
        Args: {
          after_id?: string
          brand_id: string
          list: Database['public']['Enums']['name_list']
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['name_sort']
        }
        Returns: {
          archived_at: string
          id: string
          name: string
        }[]
      }
      list_notifications: {
        Args: {
          after_id?: string
          brand_id: string
          matching_kinds?: Database['public']['Enums']['notification_kind'][]
          only_kinds?: Database['public']['Enums']['notification_kind'][]
          only_statuses?: Database['public']['Enums']['notification_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['notification_sort']
        }
        Returns: {
          amount: number
          created_at: string
          direction: Database['public']['Enums']['pay_direction']
          document_number: string
          id: string
          is_read: boolean
          kind: Database['public']['Enums']['notification_kind']
          note: string
          person_name: string
          recorded_by_name: string
          source_id: string
          summary_counts: Json
          summary_day: string
        }[]
      }
      list_opening_materials: {
        Args: {
          after_id?: string
          brand_id: string
          counted_from?: string
          counted_until?: string
          kind: Database['public']['Enums']['purchase_kind']
          only_statuses?: Database['public']['Enums']['purchase_status'][]
          only_unpriced?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['purchase_sort']
        }
        Returns: {
          counted_on: string
          created_by_name: string
          document_number: string
          id: string
          lines: number
          names: string
          total_price: number
          unpriced: number
          voided_at: string
        }[]
      }
      list_opening_stock: {
        Args: {
          after_id?: string
          brand_id: string
          only_location_ids?: string[]
          only_statuses?: Database['public']['Enums']['transaction_status'][]
          page_size?: number
          recorded_from?: string
          recorded_until?: string
          search?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          created_at: string
          created_by_name: string
          id: string
          location_name: string
          model_code: string
          period_label: string
          quantity: number
          status: Database['public']['Enums']['transaction_status']
        }[]
      }
      list_order_returns: {
        Args: {
          after_id?: string
          brand_id: string
          only_kinds?: Database['public']['Enums']['sales_order_kind'][]
          only_location_ids?: string[]
          only_statuses?: Database['public']['Enums']['transaction_status'][]
          page_size?: number
          returned_from?: string
          returned_until?: string
          search?: string
          sort?: Database['public']['Enums']['sale_sort']
        }
        Returns: {
          created_at: string
          created_by_name: string
          customer_name: string
          document_number: string
          id: string
          location_name: string
          order_number: string
          pieces: number
          reason: string
          total: number
          voided_at: string
        }[]
      }
      list_password_requests: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['password_request_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['password_request_sort']
        }
        Returns: {
          created_at: string
          full_name: string
          id: string
          staff_id: string
          status: Database['public']['Enums']['password_request_status']
          username: string
        }[]
      }
      list_pattern_codes: { Args: { brand_id: string }; Returns: string[] }
      list_pay_adjustments: {
        Args: {
          after_id?: string
          brand_id: string
          occurred_from?: string
          occurred_until?: string
          only_directions?: Database['public']['Enums']['pay_direction'][]
          only_kind_ids?: string[]
          only_person_ids?: string[]
          only_recorder_ids?: string[]
          only_statuses?: Database['public']['Enums']['pay_adjustment_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
        }
        Returns: {
          amount: number
          direction: Database['public']['Enums']['pay_direction']
          id: string
          kind_name: string
          occurred_on: string
          reason: string
          recorded_by_name: string
          slip_number: string
          status: Database['public']['Enums']['pay_adjustment_status']
          void_reason: string
          wage_payment_id: string
          worker_code: string
          worker_id: string
          worker_name: string
        }[]
      }
      list_pay_items: {
        Args: {
          brand_id: string
          pays_on: string
          wage_payment_id?: string
          worker_id: string
        }
        Returns: {
          amount: number
          day: string
          detail: string
          fits: boolean
          id: string
          kind: Database['public']['Enums']['pay_item_kind']
          model_code: string
          quantity: number
          size_name: string
          title: string
          unit_wage: number
        }[]
      }
      list_payables: {
        Args: {
          after_id?: string
          brand_id: string
          due_from?: string
          due_until?: string
          only_statuses?: Database['public']['Enums']['payable_status'][]
          only_supplier_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['payable_sort']
        }
        Returns: {
          amount: number
          document_number: string
          due_date: string
          id: string
          incurred_on: string
          paid: number
          purchase_id: string
          remaining: number
          supplier_id: string
          supplier_name: string
          voided_at: string
        }[]
      }
      list_payroll: {
        Args: {
          brand_id: string
          only_statuses?: Database['public']['Enums']['pay_line_status'][]
          only_worker_id?: string
          pays_on: string
          search?: string
          sort?: Database['public']['Enums']['payroll_sort']
        }
        Returns: {
          account_holder: string
          account_number: string
          account_provider: string
          additions: number
          balance_after: number
          card_count: number
          cutting_pieces: number
          cutting_wage: number
          deductions: number
          document_number: string
          finishing_pieces: number
          finishing_wage: number
          has_account: boolean
          line_id: string
          new_advances: number
          paid_on: string
          pieces: number
          repayment: number
          sewing_wage: number
          status: Database['public']['Enums']['pay_line_status']
          transfer_amount: number
          wage_payment_id: string
          waiting_deductions: number
          worker_code: string
          worker_id: string
          worker_name: string
        }[]
      }
      list_payroll_cuts: {
        Args: { brand_id: string; pays_on: string }
        Returns: {
          amount: number
          code: string
          cut_on: string
          id: string
          is_correction: boolean
          pieces: number
          rate: number
          spreads: number
          wage_payment_id: string
        }[]
      }
      list_payroll_days: {
        Args: { brand_id: string; pays_on: string }
        Returns: {
          level: Database['public']['Enums']['wage_level']
          pieces: number
          wage: number
          wage_payment_id: string
          weekday: number
          worker_id: string
        }[]
      }
      list_payroll_extras: {
        Args: { brand_id: string; pays_on: string }
        Returns: {
          amount: number
          id: string
          kind: Database['public']['Enums']['pay_item_kind']
          title: string
          wage_payment_id: string
        }[]
      }
      list_problem_reports: {
        Args: {
          after_id?: string
          brand_id: string
          only_sources?: Database['public']['Enums']['problem_report_source'][]
          only_statuses?: Database['public']['Enums']['problem_report_status'][]
          page_size?: number
          reported_from?: string
          reported_until?: string
          search?: string
          sort?: Database['public']['Enums']['problem_report_sort']
        }
        Returns: {
          app_version: string
          created_at: string
          description: string
          device: string
          has_error: boolean
          id: string
          recorded_by_name: string
          reporter_name: string
          screen: string
          source: Database['public']['Enums']['problem_report_source']
          status: Database['public']['Enums']['problem_report_status']
        }[]
      }
      list_product_costs: {
        Args: {
          after_id?: string
          brand_id: string
          cut_from?: string
          cut_until?: string
          only_complete?: boolean
          only_statuses?: Database['public']['Enums']['cost_status'][]
          only_with_loss?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['cost_sort']
        }
        Returns: {
          code: string
          cost_so_far: number
          cut_on: string
          cutting_cost: number
          extra_cost: number
          fabric_cost: number
          finishing_cost: number
          fixed_cost: number
          gaps: Database['public']['Enums']['cost_gap'][]
          id: string
          passed: number
          period_label: string
          photo_path: string
          pieces: number
          production_cost: number
          reject_loss: number
          rejected: number
          sewing_cost: number
          status: Database['public']['Enums']['cost_status']
          store_costs: Json
          supply_cost: number
          total_cost: number
          unit_cost: number
          unpriced: number
        }[]
      }
      list_product_models: {
        Args: {
          after_id?: string
          brand_id: string
          cut_from?: string
          cut_until?: string
          only_cutter_ids?: string[]
          only_fabric_ids?: string[]
          only_size_ids?: string[]
          only_statuses?: Database['public']['Enums']['product_model_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['product_model_sort']
        }
        Returns: {
          code: string
          cut_on: string
          cutter_name: string
          id: string
          main_fabric_name: string
          period_label: string
          pieces: number
          status: Database['public']['Enums']['product_model_status']
          unit_cost: number
        }[]
      }
      list_production_models: {
        Args: {
          after_id?: string
          brand_id: string
          only_stages?: Database['public']['Enums']['production_stage'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          at_finishing: number
          at_sewer: number
          code: string
          cut_on: string
          id: string
          in_repair: number
          in_store: number
          in_transit: number
          in_warehouse: number
          main_fabric_name: string
          on_its_way: number
          period_label: string
          to_inspect: number
          uncarded: number
        }[]
      }
      list_products: {
        Args: {
          after_id?: string
          brand_id: string
          cut_from?: string
          cut_until?: string
          only_color_ids?: string[]
          only_cutter_ids?: string[]
          only_fabric_ids?: string[]
          only_gaps?: Database['public']['Enums']['product_gap'][]
          only_levels?: Database['public']['Enums']['product_level'][]
          only_location_ids?: string[]
          only_size_ids?: string[]
          only_statuses?: Database['public']['Enums']['product_model_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['product_sort']
        }
        Returns: {
          code: string
          cut_on: string
          id: string
          is_low: boolean
          level: Database['public']['Enums']['product_level']
          main_fabric_name: string
          period_label: string
          photo_path: string
          pieces: number
          places: Json
          quantity: number
          sizes: Json
          status: Database['public']['Enums']['product_model_status']
        }[]
      }
      list_record_history: {
        Args: {
          after_id?: number
          page_size?: number
          record_id: string
          table_name: string
        }
        Returns: {
          action: Database['public']['Enums']['audit_action']
          after_data: Json
          before_data: Json
          hidden_columns: string[]
          id: number
          names: Json
          occurred_at: string
          permission_granted_by: string
          reason: string
          source_table: string
          staff_name: string
        }[]
      }
      list_reject_reasons: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['name_sort']
        }
        Returns: {
          archived_at: string
          id: string
          is_sewing_fault: boolean
          name: string
        }[]
      }
      list_reseller_regions: { Args: { brand_id: string }; Returns: string[] }
      list_resellers: {
        Args: {
          after_id?: string
          brand_id: string
          only_regions?: string[]
          only_statuses?: Database['public']['Enums']['master_status'][]
          only_unpaid?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['reseller_sort']
        }
        Returns: {
          archived_at: string
          id: string
          name: string
          phone: string
          region: string
          unpaid: number
        }[]
      }
      list_salaries: {
        Args: {
          brand_id: string
          month: string
          only_location_ids?: string[]
          only_staff_id?: string
          only_statuses?: Database['public']['Enums']['salary_status'][]
          search?: string
          sort?: Database['public']['Enums']['salary_sort']
        }
        Returns: {
          additions: number
          allowances: number
          amount: number
          balance: number
          base: number
          deductions: number
          document_number: string
          fixed_deductions: number
          is_closed: boolean
          paid_on: string
          repayment: number
          salary_payment_id: string
          staff_id: string
          staff_name: string
          status: Database['public']['Enums']['salary_status']
          waiting_deductions: number
        }[]
      }
      list_salary_adjustments: {
        Args: {
          after_id?: string
          brand_id: string
          occurred_from?: string
          occurred_until?: string
          only_directions?: Database['public']['Enums']['pay_direction'][]
          only_kind_ids?: string[]
          only_person_ids?: string[]
          only_recorder_ids?: string[]
          only_statuses?: Database['public']['Enums']['pay_adjustment_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
        }
        Returns: {
          amount: number
          direction: Database['public']['Enums']['pay_direction']
          id: string
          kind_name: string
          occurred_on: string
          reason: string
          recorded_by_name: string
          salary_payment_id: string
          slip_number: string
          staff_id: string
          staff_name: string
          status: Database['public']['Enums']['pay_adjustment_status']
          void_reason: string
        }[]
      }
      list_salary_items: {
        Args: { brand_id: string; month: string; staff_id: string }
        Returns: {
          amount: number
          fits: boolean
          id: string
          kind: Database['public']['Enums']['salary_line_kind']
          label: string
        }[]
      }
      list_salary_payments: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['transaction_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
          staff_id: string
        }
        Returns: {
          amount: number
          document_number: string
          id: string
          month: string
          paid_on: string
          repayment: number
          voided_at: string
        }[]
      }
      list_sale_staff: {
        Args: { brand_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      list_sales: {
        Args: {
          after_id?: string
          brand_id: string
          only_location_ids?: string[]
          only_methods?: Database['public']['Enums']['payment_method'][]
          only_staff_ids?: string[]
          only_statuses?: Database['public']['Enums']['sale_status'][]
          only_units?: Database['public']['Enums']['sale_unit'][]
          page_size?: number
          search?: string
          sold_from?: string
          sold_until?: string
          sort?: Database['public']['Enums']['sale_sort']
        }
        Returns: {
          created_at: string
          created_by_name: string
          customer_name: string
          document_number: string
          id: string
          location_name: string
          payment_method: Database['public']['Enums']['payment_method']
          pieces: number
          status: Database['public']['Enums']['sale_status']
          total: number
        }[]
      }
      list_sales_orders: {
        Args: {
          after_id?: string
          brand_id: string
          only_kinds?: Database['public']['Enums']['sales_order_kind'][]
          only_payments?: Database['public']['Enums']['order_payment_status'][]
          only_regions?: string[]
          only_reseller_id?: string
          only_statuses?: Database['public']['Enums']['sales_order_status'][]
          ordered_from?: string
          ordered_until?: string
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['sales_order_sort']
        }
        Returns: {
          created_by_name: string
          customer_name: string
          document_number: string
          id: string
          kind: Database['public']['Enums']['sales_order_kind']
          ordered_on: string
          payment_status: Database['public']['Enums']['order_payment_status']
          quantity: number
          region: string
          status: Database['public']['Enums']['sales_order_status']
          total_price: number
          unpaid: number
        }[]
      }
      list_sales_returns: {
        Args: {
          after_id?: string
          brand_id: string
          only_location_ids?: string[]
          only_staff_ids?: string[]
          only_statuses?: Database['public']['Enums']['transaction_status'][]
          page_size?: number
          returned_from?: string
          returned_until?: string
          search?: string
          sort?: Database['public']['Enums']['sale_sort']
        }
        Returns: {
          created_at: string
          created_by_name: string
          customer_name: string
          document_number: string
          id: string
          location_name: string
          pieces: number
          refund_method: Database['public']['Enums']['payment_method']
          sale_number: string
          total: number
          voided_at: string
        }[]
      }
      list_sellable_items: {
        Args: { location_id: string; product_model_id: string; sales_order_id?: string }
        Returns: {
          color_name: string
          id: string
          price: number
          promised: number
          quantity: number
          size_id: string
          size_name: string
        }[]
      }
      list_sellable_models: {
        Args: {
          after_id?: string
          brand_id: string
          location_id: string
          only_color_ids?: string[]
          only_size_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['sellable_sort']
        }
        Returns: {
          code: string
          id: string
          period_label: string
          photo_path: string
          sizes: Json
          sold_today: number
        }[]
      }
      list_sewing_cards: {
        Args: {
          after_id?: string
          brand_id: string
          handed_in_from?: string
          handed_in_until?: string
          only_product_model_id?: string
          only_size_ids?: string[]
          only_statuses?: Database['public']['Enums']['sewing_card_status'][]
          only_with_rejects?: boolean
          only_worker_ids?: string[]
          only_workshop_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['sewing_card_sort']
          taken_from?: string
          taken_until?: string
        }
        Returns: {
          colors: Json
          days_out: number
          handed_in_on: string
          id: string
          is_inspected: boolean
          maker_code: string
          maker_name: string
          model_code: string
          number: string
          quantity: number
          size_name: string
          status: Database['public']['Enums']['sewing_card_status']
          taken_on: string
        }[]
      }
      list_sewing_cards_to_print: {
        Args: {
          only_card_batch_id?: string
          only_product_model_id?: string
          only_sewing_card_id?: string
          only_unprinted?: boolean
        }
        Returns: {
          colors: Json
          cutter_name: string
          id: string
          maker_code: string
          maker_name: string
          model_code: string
          number: string
          period_label: string
          print_count: number
          quantity: number
          size_name: string
          taken_on: string
          wage_level: Database['public']['Enums']['wage_level']
        }[]
      }
      list_sewing_workshops: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['name_sort']
        }
        Returns: {
          archived_at: string
          code: string
          id: string
          name: string
          phone: string
        }[]
      }
      list_sizes: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['master_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['size_sort']
        }
        Returns: {
          archived_at: string
          id: string
          name: string
        }[]
      }
      list_staff: {
        Args: {
          after_id?: string
          brand_id: string
          only_location_ids?: string[]
          only_roles?: Database['public']['Enums']['staff_role'][]
          only_statuses?: Database['public']['Enums']['staff_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['staff_sort']
        }
        Returns: {
          created_at: string
          full_name: string
          id: string
          is_developer: boolean
          is_owner: boolean
          roles: Database['public']['Enums']['staff_role'][]
          status: Database['public']['Enums']['staff_status']
          username: string
        }[]
      }
      list_staff_cash_advance_movements: {
        Args: {
          after_id?: string
          brand_id: string
          occurred_from?: string
          occurred_until?: string
          only_kinds?: Database['public']['Enums']['cash_advance_kind'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['amount_sort']
          staff_id: string
        }
        Returns: {
          amount: number
          balance: number
          cash_account_name: string
          document_number: string
          id: string
          kind: Database['public']['Enums']['cash_advance_kind']
          note: string
          occurred_on: string
          recorded_by_name: string
          salary_payment_id: string
          slip_number: string
          void_reason: string
          voided_at: string
        }[]
      }
      list_staff_cash_advances: {
        Args: {
          after_id?: string
          brand_id: string
          moved_from?: string
          moved_until?: string
          only_statuses?: Database['public']['Enums']['cash_advance_status'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['cash_advance_sort']
        }
        Returns: {
          balance: number
          last_moved_on: string
          staff_id: string
          staff_name: string
        }[]
      }
      list_stock: {
        Args: {
          after_id?: string
          brand_id: string
          only_color_ids?: string[]
          only_levels?: Database['public']['Enums']['stock_level'][]
          only_location_ids?: string[]
          only_size_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['stock_sort']
        }
        Returns: {
          changed_at: string
          code: string
          id: string
          main_fabric_name: string
          period_label: string
          quantity: number
          set_count: number
        }[]
      }
      list_stock_counts: {
        Args: {
          after_id?: string
          brand_id: string
          only_location_ids?: string[]
          only_statuses?: Database['public']['Enums']['stock_count_status'][]
          only_with_difference?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['stock_count_sort']
          started_from?: string
          started_until?: string
        }
        Returns: {
          created_at: string
          created_by_name: string
          difference: number
          document_number: string
          id: string
          location_name: string
          model_count: number
          status: Database['public']['Enums']['stock_count_status']
        }[]
      }
      list_stock_models: {
        Args: {
          after_id?: string
          brand_id: string
          in_stock_at?: string
          page_size?: number
          search?: string
        }
        Returns: {
          code: string
          cut_on: string
          id: string
          main_fabric_name: string
          period_label: string
          quantity: number
        }[]
      }
      list_stock_movements: {
        Args: {
          after_id?: string
          brand_id: string
          moved_from?: string
          moved_until?: string
          only_location_ids?: string[]
          only_product_model_id?: string
          only_sources?: Database['public']['Enums']['stock_source'][]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['quantity_sort']
        }
        Returns: {
          created_by_name: string
          document_number: string
          id: string
          is_reversal: boolean
          lines: Json
          location_name: string
          model_code: string
          moved_at: string
          period_label: string
          product_model_id: string
          quantity: number
          source_id: string
          source_type: Database['public']['Enums']['stock_source']
        }[]
      }
      list_suppliers: {
        Args: {
          after_id?: string
          brand_id: string
          only_statuses?: Database['public']['Enums']['master_status'][]
          only_with_debt?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['supplier_sort']
        }
        Returns: {
          archived_at: string
          debt: number
          id: string
          name: string
          phone: string
        }[]
      }
      list_supplies: {
        Args: {
          after_id?: string
          brand_id: string
          only_levels?: Database['public']['Enums']['supply_level'][]
          only_statuses?: Database['public']['Enums']['master_status'][]
          only_type_ids?: string[]
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['supply_sort']
        }
        Returns: {
          archived_at: string
          code: string
          id: string
          last_price: number
          last_purchased_on: string
          level: Database['public']['Enums']['supply_level']
          minimum_quantity: number
          name: string
          remaining: number
          type_name: string
          unit: Database['public']['Enums']['supply_unit']
        }[]
      }
      list_supplies_left: {
        Args: { brand_id: string }
        Returns: {
          id: string
          remaining: number
        }[]
      }
      list_supply_purchases: {
        Args: {
          after_id?: string
          brand_id: string
          only_payments?: Database['public']['Enums']['purchase_payment'][]
          only_statuses?: Database['public']['Enums']['purchase_status'][]
          only_supplier_ids?: string[]
          only_supply_id?: string
          only_unpriced?: boolean
          page_size?: number
          purchased_from?: string
          purchased_until?: string
          search?: string
          sort?: Database['public']['Enums']['purchase_sort']
        }
        Returns: {
          document_number: string
          id: string
          is_unpriced: boolean
          payment: Database['public']['Enums']['purchase_payment']
          price_per_unit: number
          purchase_id: string
          purchased_on: string
          quantity: number
          supplier_name: string
          supply_name: string
          total_price: number
          unit: Database['public']['Enums']['supply_unit']
          voided_at: string
        }[]
      }
      list_supply_usages: {
        Args: {
          after_id?: string
          brand_id: string
          only_product_model_id?: string
          only_supply_id?: string
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['purchase_sort']
          used_from?: string
          used_until?: string
        }
        Returns: {
          can_void: boolean
          created_by_name: string
          id: string
          model_code: string
          note: string
          own_void_until: string
          product_model_id: string
          quantity: number
          sources: Json
          supply_id: string
          supply_name: string
          total_cost: number
          unit: Database['public']['Enums']['supply_unit']
          used_on: string
        }[]
      }
      list_unfilled_cuts: { Args: { brand_id: string }; Returns: Json }
      list_wage_rates: {
        Args: { brand_id: string; sewing_workshop_id?: string }
        Returns: {
          easy: number
          effective_from: string
          hard: number
          medium: number
          status: Database['public']['Enums']['wage_rate_status']
        }[]
      }
      list_work_orders: {
        Args: {
          after_id?: string
          brand_id: string
          only_changed?: boolean
          only_cutter_ids?: string[]
          only_fabric_ids?: string[]
          only_size_ids?: string[]
          only_statuses?: Database['public']['Enums']['work_order_status'][]
          ordered_from?: string
          ordered_until?: string
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['work_order_sort']
        }
        Returns: {
          code: string
          cutter_name: string
          id: string
          is_changed: boolean
          main_fabric_name: string
          ordered_on: string
          pattern_code: string
          photo_path: string
          sizes: Json
          status: Database['public']['Enums']['work_order_status']
        }[]
      }
      list_worker_books: {
        Args: {
          brand_id: string
          first_day: string
          last_day: string
          only_worker_id?: string
        }
        Returns: {
          account_holder: string
          account_number: string
          account_provider: string
          opening_balance: number
          weeks: Json
          worker_code: string
          worker_id: string
          worker_name: string
        }[]
      }
      list_workers: {
        Args: {
          after_id?: string
          brand_id: string
          only_kinds?: Database['public']['Enums']['work_kind'][]
          only_statuses?: Database['public']['Enums']['master_status'][]
          only_with_advance?: boolean
          page_size?: number
          search?: string
          sort?: Database['public']['Enums']['worker_sort']
        }
        Returns: {
          advance: number
          archived_at: string
          code: string
          does_cutting: boolean
          does_finishing: boolean
          does_sewing: boolean
          id: string
          makes_samples: boolean
          name: string
          phone: string
        }[]
      }
      merge_customers: { Args: { kept_id: string; merged_id: string }; Returns: string }
      move_cards_to_payday: {
        Args: { brand_id: string; pays_on: string; sewing_card_ids: string[] }
        Returns: undefined
      }
      move_doubleco: {
        Args: { brand_id: string; data: Json; keep?: boolean }
        Returns: Database['public']['CompositeTypes']['move_result']
        SetofOptions: {
          from: '*'
          to: 'move_result'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      my_account: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          id: string
          must_change_password: boolean
          status: Database['public']['Enums']['staff_status']
          username: string
        }[]
      }
      my_brands: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          is_owner: boolean
          name: string
          permissions: Database['public']['Enums']['staff_permission'][]
          primary_color: string
          roles: Database['public']['Enums']['staff_role'][]
          session_timeout_minutes: number
          subdomain: string
        }[]
      }
      my_waiting_work: {
        Args: { brand_id: string }
        Returns: {
          amount: number
          kind: Database['public']['Enums']['waiting_kind']
        }[]
      }
      open_draft: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key: string
          form_name: string
          mode?: string
          record_id?: string
        }
        Returns: {
          can_edit: boolean
          content: Json
          editing_by_name: string
          id: string
          is_own_session: boolean
          last_edited_by_name: string
          original: Json
          started_by_name: string
          updated_at: string
        }[]
      }
      order_finishing_tasks: {
        Args: { brand_id: string; finishing_task_ids: string[] }
        Returns: undefined
      }
      order_sizes: { Args: { brand_id: string; size_ids: string[] }; Returns: undefined }
      pack_sales_order: { Args: { sales_order_id: string }; Returns: undefined }
      pay_salaries: {
        Args: {
          brand_id: string
          cash_account_id: string
          expected_total: number
          month: string
          paid_on: string
          payments: Json
        }
        Returns: number
      }
      pay_wages: {
        Args: { cash_account_id: string; paid_on: string; wage_payment_ids: string[] }
        Returns: undefined
      }
      plan_repayment: {
        Args: {
          amount: number
          brand_id: string
          is_confirmed?: boolean
          pays_on: string
          worker_id: string
        }
        Returns: undefined
      }
      preview_cash_closing: {
        Args: { brand_id: string; location_id: string }
        Returns: {
          account_name: string
          cash_sales: number
          last_closed_at: string
          opening_amount: number
          others: number
          qris: number
          recorded_amount: number
          refunds: number
          transfers: number
        }[]
      }
      preview_cutting: {
        Args: {
          brand_id: string
          cutter_id?: string
          main_fabric_id?: string
          product_model_id?: string
          short_code?: string
          usages: Json
        }
        Returns: {
          code: string
          colorways: Json
          fabric_id: string
          fabric_short_code: string
        }[]
      }
      preview_fabric_purchase: {
        Args: {
          quantities: number[]
          unit: Database['public']['Enums']['quantity_unit']
          unit_price: number
        }
        Returns: {
          total_price: number
          total_quantity: number
        }[]
      }
      preview_fabric_receipt: {
        Args: { lines: Json }
        Returns: {
          panels: number
          total_price: number
          yards: number
        }[]
      }
      preview_fixed_costs: {
        Args: { brand_id: string; lines: Json; rounding_step: number; starts_on: string }
        Returns: {
          amounts: Json
          changed_final_count: number
          model_count: number
          production_total: number
          stores: Json
        }[]
      }
      preview_order_return: {
        Args: { items: Json; sales_order_id: string }
        Returns: {
          money_back: number
          total: number
        }[]
      }
      preview_product_costs: {
        Args: {
          items: Json
          known_cost?: number
          product_model_id: string
          without_finishing?: boolean
          without_supplies?: boolean
        }
        Returns: Json
      }
      preview_sales_return: { Args: { items: Json; sale_id: string }; Returns: number }
      preview_work_order_code: {
        Args: {
          brand_id: string
          cutter_id: string
          main_fabric_id: string
          short_code?: string
          work_order_id?: string
        }
        Returns: string
      }
      read_notifications: {
        Args: { brand_id: string; notification_id?: string }
        Returns: undefined
      }
      receive_fabrics: {
        Args: {
          brand_id: string
          cash_account_id?: string
          draft_id?: string
          due_date?: string
          editing_key?: string
          lines: Json
          new_fabrics?: Json
          note?: string
          payment: Database['public']['Enums']['purchase_payment']
          purchase_id: string
          purchased_on: string
          supplier_id: string
        }
        Returns: string
      }
      receive_finishing_batch: {
        Args: {
          draft_id?: string
          editing_key?: string
          finishing_batch_id: string
          received: Json
        }
        Returns: undefined
      }
      receive_goods: {
        Args: {
          delivery_note_id: string
          draft_id?: string
          editing_key?: string
          received: Json
        }
        Returns: undefined
      }
      receive_sales_order: { Args: { sales_order_id: string }; Returns: undefined }
      record_cash_advance: {
        Args: {
          amount: number
          brand_id: string
          cash_account_id?: string
          draft_id?: string
          editing_key?: string
          kind: Database['public']['Enums']['cash_advance_kind']
          note?: string
          occurred_on: string
          worker_id: string
        }
        Returns: undefined
      }
      record_cash_entry: {
        Args: {
          amount: number
          brand_id: string
          cash_account_id: string
          cash_category_id: string
          draft_id?: string
          editing_key?: string
          kind: Database['public']['Enums']['cash_category_kind']
          note?: string
          occurred_on: string
        }
        Returns: string
      }
      record_cash_transfer: {
        Args: {
          amount: number
          brand_id: string
          draft_id?: string
          editing_key?: string
          fee: number
          from_account_id: string
          note?: string
          occurred_on: string
          to_account_id: string
        }
        Returns: string
      }
      record_cut_fabrics: {
        Args: { brand_id: string; cuts: Json; draft_id?: string; editing_key?: string }
        Returns: number
      }
      record_cutting: {
        Args: {
          brand_id: string
          cut_on: string
          cutter_id: string
          draft_id?: string
          editing_key?: string
          main_fabric_id: string
          note?: string
          own_rate?: number
          product_model_id: string
          results: Json
          short_code: string
          spreads?: number
          usages: Json
          work_order_id?: string
        }
        Returns: string
      }
      record_doubleco_bundles: {
        Args: { bundles: Json; order_id: string; taken_on: string }
        Returns: string[]
      }
      record_error: {
        Args: {
          app_version?: string
          brand_subdomain?: string
          message: string
          screen: string
          stack?: string
          times?: number
        }
        Returns: string
      }
      record_fabric_purchase: {
        Args: {
          brand_id: string
          cash_account_id?: string
          colorways: Json
          draft_id?: string
          due_date?: string
          editing_key?: string
          fabric_id: string
          note?: string
          payment: Database['public']['Enums']['purchase_payment']
          purchase_id: string
          purchased_on: string
          supplier_id: string
          unit: Database['public']['Enums']['quantity_unit']
          unit_price: number
        }
        Returns: string
      }
      record_finishing_defects: {
        Args: {
          draft_id?: string
          editing_key?: string
          found_on: string
          lines: Json
          note?: string
          product_model_id: string
        }
        Returns: undefined
      }
      record_finishing_work: {
        Args: {
          draft_id?: string
          editing_key?: string
          lines: Json
          note?: string
          product_model_id: string
          worked_on: string
        }
        Returns: undefined
      }
      record_hand_ins: {
        Args: {
          brand_id: string
          cards: Json
          draft_id?: string
          editing_key?: string
          handed_in_on: string
          sewing_workshop_id?: string
          worker_id?: string
        }
        Returns: undefined
      }
      record_inspection: {
        Args: { inspected_on: string; items: Json; note?: string; sewing_card_id: string }
        Returns: undefined
      }
      record_model_supplies: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          note?: string
          save_id: string
          usages: Json
          used_on: string
        }
        Returns: undefined
      }
      record_opening_balances: {
        Args: {
          balances: Json
          brand_id: string
          draft_id?: string
          editing_key?: string
          occurred_on: string
        }
        Returns: number
      }
      record_opening_fabrics: {
        Args: {
          brand_id: string
          counted_on: string
          draft_id?: string
          editing_key?: string
          lines: Json
          new_fabrics?: Json
          note?: string
          purchase_id: string
        }
        Returns: string
      }
      record_opening_payables: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          lines: Json
          new_suppliers?: Json
        }
        Returns: number
      }
      record_opening_stock: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          location_id: string
          note?: string
          pieces: Json
          product_model_id: string
          stock_opening_id: string
        }
        Returns: undefined
      }
      record_opening_stocks: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          location_id: string
          new_colors?: Json
          note?: string
          openings: Json
          past_models?: Json
        }
        Returns: undefined
      }
      record_opening_supplies: {
        Args: {
          brand_id: string
          counted_on: string
          draft_id?: string
          editing_key?: string
          lines: Json
          new_supplies?: Json
          note?: string
          purchase_id: string
        }
        Returns: string
      }
      record_order_payment: {
        Args: {
          amount: number
          cash_account_id: string
          paid_on: string
          payment_id: string
          sales_order_id: string
        }
        Returns: undefined
      }
      record_order_refund: {
        Args: {
          cash_account_id: string
          paid_on: string
          payment_id: string
          sales_order_id: string
        }
        Returns: undefined
      }
      record_order_return: {
        Args: {
          draft_id?: string
          editing_key?: string
          items: Json
          location_id: string
          order_return_id: string
          reason: string
          refund_from?: string
          sales_order_id: string
        }
        Returns: undefined
      }
      record_past_model: {
        Args: {
          brand_id: string
          cut_on: string
          cutter_id: string
          draft_id?: string
          editing_key?: string
          main_fabric_id: string
          note?: string
          product_model_id: string
          sequence_number: number
        }
        Returns: string
      }
      record_pay_adjustment: {
        Args: {
          amount: number
          brand_id: string
          direction: Database['public']['Enums']['pay_direction']
          draft_id?: string
          editing_key?: string
          kind_id?: string
          occurred_on: string
          reason: string
          worker_id: string
        }
        Returns: undefined
      }
      record_payable_payment: {
        Args: {
          brand_id: string
          cash_account_id: string
          draft_id?: string
          editing_key?: string
          items: Json
          note?: string
          paid_on: string
          supplier_id: string
        }
        Returns: string
      }
      record_problem_report: {
        Args: {
          brand_id: string
          description: string
          draft_id?: string
          editing_key?: string
          reporter_id?: string
          source: Database['public']['Enums']['problem_report_source']
        }
        Returns: string
      }
      record_salary_adjustment: {
        Args: {
          amount: number
          brand_id: string
          direction: Database['public']['Enums']['pay_direction']
          draft_id?: string
          editing_key?: string
          kind_id?: string
          occurred_on: string
          reason: string
          staff_id: string
        }
        Returns: undefined
      }
      record_sale: {
        Args: {
          brand_id: string
          cash_received?: number
          customer_id?: string
          customer_name?: string
          customer_phone?: string
          discount?: number
          draft_id?: string
          editing_key?: string
          lines: Json
          location_id: string
          payment_method: Database['public']['Enums']['payment_method']
          sale_id: string
        }
        Returns: undefined
      }
      record_sales_return: {
        Args: {
          draft_id?: string
          editing_key?: string
          items: Json
          reason?: string
          refund_method: Database['public']['Enums']['payment_method']
          sale_id: string
          sales_return_id: string
        }
        Returns: undefined
      }
      record_sewing_card_prints: {
        Args: { sewing_card_ids: string[] }
        Returns: undefined
      }
      record_staff_cash_advance: {
        Args: {
          amount: number
          brand_id: string
          cash_account_id?: string
          draft_id?: string
          editing_key?: string
          kind: Database['public']['Enums']['cash_advance_kind']
          note?: string
          occurred_on: string
          staff_id: string
        }
        Returns: undefined
      }
      record_supply_purchase: {
        Args: {
          brand_id: string
          cash_account_id?: string
          draft_id?: string
          due_date?: string
          editing_key?: string
          note?: string
          payment: Database['public']['Enums']['purchase_payment']
          purchase_id: string
          purchased_on: string
          quantity: number
          supplier_id: string
          supply_id: string
          total_price: number
        }
        Returns: string
      }
      record_supply_usages: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          note?: string
          product_model_id: string
          usages: Json
          used_on: string
        }
        Returns: undefined
      }
      reject_password_request: { Args: { request_id: string }; Returns: undefined }
      release_password_request: { Args: { token: string }; Returns: undefined }
      remove_counted_model: {
        Args: { product_model_id: string; stock_count_id: string }
        Returns: undefined
      }
      remove_push_device: { Args: { endpoint: string }; Returns: undefined }
      reopen_doubleco_payroll: {
        Args: { brand_id: string; pays_on: string; reason: string }
        Returns: number
      }
      reopen_fiscal_period: { Args: { fiscal_period_id: string }; Returns: undefined }
      reopen_staff: {
        Args: { staff_id: string }
        Returns: Database['public']['Enums']['staff_status']
      }
      report_problem: {
        Args: {
          brand_id: string
          description: string
          error_log_id?: string
          screen: string
        }
        Returns: string
      }
      reset_staff_password: { Args: { staff_id: string }; Returns: string }
      return_finishing_repair: {
        Args: { finishing_defect_id: string }
        Returns: undefined
      }
      save_brand_settings: {
        Args: {
          address: string
          brand_id: string
          document_footer: string
          draft_id?: string
          editing_key?: string
          name: string
          prefixes: Json
          primary_color: string
          session_timeout_minutes: number
          sewing_day_limit?: number
          whatsapp_number: string
        }
        Returns: undefined
      }
      save_cash_account: {
        Args: {
          brand_id: string
          cash_account_id: string
          draft_id?: string
          editing_key?: string
          kind: Database['public']['Enums']['cash_account_kind']
          location_id?: string
          name: string
        }
        Returns: undefined
      }
      save_cash_category: {
        Args: {
          brand_id: string
          cash_category_id: string
          draft_id?: string
          editing_key?: string
          is_business_expense: boolean
          kind: Database['public']['Enums']['cash_category_kind']
          name: string
        }
        Returns: undefined
      }
      save_cost_sheet: {
        Args: { brand_id: string; costs: Json; draft_id?: string; editing_key?: string }
        Returns: undefined
      }
      save_counted_model: {
        Args: {
          draft_id?: string
          editing_key?: string
          pieces: Json
          product_model_id: string
          stock_count_id: string
        }
        Returns: undefined
      }
      save_customer: {
        Args: {
          address?: string
          brand_id: string
          customer_id: string
          draft_id?: string
          editing_key?: string
          name: string
          phone?: string
        }
        Returns: undefined
      }
      save_cutter: {
        Args: {
          brand_id: string
          cutter_id: string
          draft_id?: string
          editing_key?: string
          initials: string
          name: string
        }
        Returns: undefined
      }
      save_cutting_rates: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          effective_from: string
          rates: Json
        }
        Returns: undefined
      }
      save_daily_summary: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          parts: Database['public']['Enums']['daily_summary_part'][]
          send_time?: string
        }
        Returns: undefined
      }
      save_doubleco_order: {
        Args: {
          brand_id: string
          change_note?: string
          combination_name?: string
          cutter_name: string
          fabric_name: string
          level?: Database['public']['Enums']['wage_level']
          note?: string
          order_id: string
          ordered_on: string
          pattern_code?: string
          short_code?: string
          size_names?: string[]
        }
        Returns: string
      }
      save_doubleco_samples: {
        Args: {
          brand_id: string
          high: number
          low: number
          occurred_on: string
          worker_id: string
        }
        Returns: undefined
      }
      save_doubleco_wage: {
        Args: {
          level?: Database['public']['Enums']['wage_level']
          order_id: string
          own_wage?: number
        }
        Returns: number
      }
      save_draft: {
        Args: { content?: Json; draft_id: string; editing_key: string }
        Returns: string
      }
      save_fabric: {
        Args: {
          brand_id: string
          colorways: Json
          draft_id?: string
          editing_key?: string
          fabric_id: string
          fabric_type_id: string
          name: string
          short_code: string
          supplier_id: string
          unit: Database['public']['Enums']['fabric_unit']
          vendor_code: string
        }
        Returns: undefined
      }
      save_finishing_rates: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          effective_from: string
          product_model_id?: string
          rates: Json
        }
        Returns: undefined
      }
      save_finishing_task: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          finishing_task_id: string
          name: string
        }
        Returns: undefined
      }
      save_fixed_costs: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          is_confirmed?: boolean
          lines: Json
          rounding_step: number
          starts_on: string
        }
        Returns: string
      }
      save_location: {
        Args: {
          address: string
          brand_id: string
          draft_id?: string
          editing_key?: string
          kind: Database['public']['Enums']['location_kind']
          location_id: string
          name: string
        }
        Returns: undefined
      }
      save_model_wage: {
        Args: {
          corrects_paid?: boolean
          draft_id?: string
          editing_key?: string
          level: Database['public']['Enums']['wage_level']
          own_wage: number
          product_model_id: string
        }
        Returns: undefined
      }
      save_name: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          list: Database['public']['Enums']['name_list']
          name: string
          name_id: string
        }
        Returns: undefined
      }
      save_opening_prices: {
        Args: {
          draft_id?: string
          editing_key?: string
          prices: Json
          purchase_id: string
        }
        Returns: undefined
      }
      save_price_list: {
        Args: { brand_id: string; draft_id?: string; editing_key?: string; prices: Json }
        Returns: undefined
      }
      save_print_offset: {
        Args: {
          brand_id: string
          left_mm: number
          paper: Database['public']['Enums']['printed_paper']
          top_mm: number
        }
        Returns: undefined
      }
      save_product_costs: {
        Args: {
          draft_id?: string
          editing_key?: string
          items: Json
          known_cost?: number
          note?: string
          product_model_id: string
          without_finishing?: boolean
          without_supplies?: boolean
        }
        Returns: undefined
      }
      save_product_minimums: {
        Args: {
          draft_id?: string
          editing_key?: string
          minimums: Json
          product_model_id: string
        }
        Returns: undefined
      }
      save_product_prices: {
        Args: {
          draft_id?: string
          editing_key?: string
          prices: Json
          product_model_id: string
        }
        Returns: undefined
      }
      save_profile: {
        Args: {
          birth_date?: string
          draft_id?: string
          editing_key?: string
          full_name: string
          phone: string
        }
        Returns: undefined
      }
      save_push_device: {
        Args: {
          auth_secret: string
          brand_id: string
          endpoint: string
          public_key: string
        }
        Returns: undefined
      }
      save_push_keys: {
        Args: { private_key: string; public_key: string; push_key: string }
        Returns: Json
      }
      save_reject_reason: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          is_sewing_fault: boolean
          name: string
          reject_reason_id: string
        }
        Returns: undefined
      }
      save_reseller: {
        Args: {
          address?: string
          brand_id: string
          draft_id?: string
          editing_key?: string
          name: string
          phone?: string
          region: string
          reseller_id: string
        }
        Returns: undefined
      }
      save_salary_components: {
        Args: {
          brand_id: string
          components: Json
          draft_id?: string
          editing_key?: string
          staff_id: string
          starts_month: string
        }
        Returns: undefined
      }
      save_sales_order: {
        Args: {
          address?: string
          brand_id: string
          customer_id?: string
          customer_name?: string
          discount?: number
          draft_id?: string
          editing_key?: string
          kind: Database['public']['Enums']['sales_order_kind']
          lines: Json
          location_id: string
          note?: string
          ordered_on: string
          paid_into?: string
          phone?: string
          reseller_id?: string
          sales_order_id: string
          shipping_fee?: number
          total_price: number
        }
        Returns: undefined
      }
      save_sewing_workshop: {
        Args: {
          brand_id: string
          code: string
          draft_id?: string
          editing_key?: string
          name: string
          note: string
          phone: string
          sewing_workshop_id: string
        }
        Returns: undefined
      }
      save_size: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          name: string
          size_id: string
        }
        Returns: undefined
      }
      save_standard_costs: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          lines: Json
          starts_on?: string
        }
        Returns: undefined
      }
      save_store_accounts: {
        Args: {
          draft_id?: string
          editing_key?: string
          location_id: string
          qris_account_id?: string
          transfer_account_id?: string
        }
        Returns: undefined
      }
      save_supplier: {
        Args: {
          address: string
          brand_id: string
          draft_id?: string
          editing_key?: string
          name: string
          phone: string
          supplier_id: string
        }
        Returns: undefined
      }
      save_supply: {
        Args: {
          brand_id: string
          code: string
          draft_id?: string
          editing_key?: string
          minimum_quantity?: number
          name: string
          supply_id: string
          supply_type_id: string
          unit: Database['public']['Enums']['supply_unit']
        }
        Returns: undefined
      }
      save_wage_rates: {
        Args: {
          brand_id: string
          draft_id?: string
          easy: number
          editing_key?: string
          effective_from: string
          hard: number
          medium: number
          sewing_workshop_id?: string
        }
        Returns: undefined
      }
      save_work_order: {
        Args: {
          brand_id: string
          change_note?: string
          combination_fabric_ids: string[]
          cutter_id: string
          draft_id?: string
          editing_key?: string
          main_fabric_id: string
          note?: string
          ordered_on: string
          pattern_code?: string
          photo_path?: string
          short_code?: string
          size_ids: string[]
          work_order_id: string
        }
        Returns: string
      }
      save_worker: {
        Args: {
          account_holder?: string
          account_kind?: Database['public']['Enums']['payment_account_kind']
          account_number?: string
          brand_id: string
          code: string
          does_cutting?: boolean
          does_finishing: boolean
          does_sewing: boolean
          draft_id?: string
          editing_key?: string
          makes_samples: boolean
          name: string
          note: string
          phone: string
          provider?: string
          worker_id: string
        }
        Returns: undefined
      }
      save_worker_sheet: {
        Args: { brand_id: string; draft_id?: string; editing_key?: string; workers: Json }
        Returns: undefined
      }
      search_everything: {
        Args: {
          brand_id: string
          kind_words?: Json
          only_kind?: Database['public']['Enums']['search_kind']
          page_size?: number
          search: string
        }
        Returns: {
          code: string
          detail: string
          distance: number
          happened_on: string
          id: string
          is_guess: boolean
          kind: Database['public']['Enums']['search_kind']
          state: Database['public']['Enums']['search_state']
          title: string
          total: number
        }[]
      }
      send_goods: {
        Args: {
          brand_id: string
          delivery_note_id: string
          draft_id?: string
          editing_key?: string
          from_location_id: string
          note?: string
          pieces: Json
          to_location_id: string
        }
        Returns: undefined
      }
      send_sales_order: {
        Args: { courier?: string; sales_order_id: string; tracking_number?: string }
        Returns: undefined
      }
      separate_customer: { Args: { customer_id: string }; Returns: undefined }
      set_cash_account_archived: {
        Args: { archived: boolean; cash_account_id: string }
        Returns: undefined
      }
      set_cash_category_archived: {
        Args: { archived: boolean; cash_category_id: string }
        Returns: undefined
      }
      set_customer_archived: {
        Args: { archived: boolean; customer_id: string }
        Returns: undefined
      }
      set_cutter_archived: {
        Args: { archived: boolean; cutter_id: string }
        Returns: undefined
      }
      set_cutting_spreads: {
        Args: { brand_id: string; cuts: Json; draft_id?: string; editing_key?: string }
        Returns: undefined
      }
      set_doubleco_photo: {
        Args: { order_id: string; photo_id: string }
        Returns: undefined
      }
      set_fabric_archived: {
        Args: { archived: boolean; fabric_id: string }
        Returns: undefined
      }
      set_finishing_task_archived: {
        Args: { archived: boolean; finishing_task_id: string }
        Returns: undefined
      }
      set_location_archived: {
        Args: { archived: boolean; location_id: string }
        Returns: undefined
      }
      set_name_archived: {
        Args: {
          archived: boolean
          list: Database['public']['Enums']['name_list']
          name_id: string
        }
        Returns: undefined
      }
      set_pay_day: { Args: { brand_id: string; pay_day: number }; Returns: undefined }
      set_problem_report_status: {
        Args: {
          report_id: string
          status: Database['public']['Enums']['problem_report_status']
        }
        Returns: undefined
      }
      set_product_model_archived: {
        Args: { archived: boolean; product_model_id: string }
        Returns: undefined
      }
      set_product_photo: {
        Args: { photo_id: string; product_model_id: string }
        Returns: undefined
      }
      set_reject_reason_archived: {
        Args: { archived: boolean; reject_reason_id: string }
        Returns: undefined
      }
      set_reseller_archived: {
        Args: { archived: boolean; reseller_id: string }
        Returns: undefined
      }
      set_reseller_debt_limit: {
        Args: { debt_limit?: number; reseller_id: string }
        Returns: undefined
      }
      set_sewing_card_maker: {
        Args: { sewing_card_id: string; sewing_workshop_id: string; worker_id: string }
        Returns: undefined
      }
      set_sewing_workshop_archived: {
        Args: { archived: boolean; sewing_workshop_id: string }
        Returns: undefined
      }
      set_size_archived: {
        Args: { archived: boolean; size_id: string }
        Returns: undefined
      }
      set_staff_access: {
        Args: {
          brand_id: string
          location_ids?: string[]
          permissions?: Database['public']['Enums']['staff_permission'][]
          roles: Database['public']['Enums']['staff_role'][]
          staff_id: string
        }
        Returns: undefined
      }
      set_supplier_archived: {
        Args: { archived: boolean; supplier_id: string }
        Returns: undefined
      }
      set_supply_archived: {
        Args: { archived: boolean; supply_id: string }
        Returns: undefined
      }
      set_worker_archived: {
        Args: { archived: boolean; worker_id: string }
        Returns: undefined
      }
      settle_delivery_difference: {
        Args: {
          delivery_note_id: string
          product_item_id: string
          settlement: Database['public']['Enums']['difference_settlement']
        }
        Returns: undefined
      }
      start_draft: {
        Args: {
          brand_id: string
          content: Json
          draft_id: string
          editing_key: string
          form_name: string
          original?: Json
          record_id?: string
        }
        Returns: string
      }
      start_stock_count: {
        Args: {
          brand_id: string
          draft_id?: string
          editing_key?: string
          location_id: string
          note?: string
          stock_count_id: string
        }
        Returns: undefined
      }
      step_back_sales_order: {
        Args: { reason?: string; sales_order_id: string }
        Returns: undefined
      }
      suggest_initials: { Args: { brand_id: string; name: string }; Returns: string }
      suggest_short_code: { Args: { brand_id: string; name: string }; Returns: string }
      suggest_short_codes: {
        Args: { brand_id: string; names: string[]; taken?: string[] }
        Returns: string[]
      }
      try_push_device: { Args: { endpoint: string }; Returns: undefined }
      undo_goods_receipt: {
        Args: { delivery_note_id: string; reason: string }
        Returns: undefined
      }
      undo_sewing_card_hand_in: {
        Args: { reason: string; sewing_card_id: string }
        Returns: undefined
      }
      undo_wage_paid: {
        Args: { reason: string; wage_payment_id: string }
        Returns: undefined
      }
      use_password_request: { Args: { token: string }; Returns: string }
      use_reseller_credit: { Args: { sales_order_id: string }; Returns: undefined }
      void_cash_advance: {
        Args: { cash_advance_movement_id: string; reason: string }
        Returns: undefined
      }
      void_cash_closing: {
        Args: { cash_closing_id: string; reason: string }
        Returns: undefined
      }
      void_cash_entry: {
        Args: { cash_entry_id: string; reason: string }
        Returns: undefined
      }
      void_cutting: {
        Args: { product_model_id: string; reason: string }
        Returns: undefined
      }
      void_delivery: {
        Args: { delivery_note_id: string; reason: string }
        Returns: undefined
      }
      void_doubleco_order: {
        Args: { order_id: string; reason: string; with_cards?: boolean }
        Returns: undefined
      }
      void_finishing_batch: {
        Args: { finishing_batch_id: string; reason: string }
        Returns: undefined
      }
      void_finishing_defect: {
        Args: { finishing_defect_id: string; reason: string }
        Returns: undefined
      }
      void_finishing_work: {
        Args: { finishing_work_log_id: string; reason: string }
        Returns: undefined
      }
      void_fixed_cost_sheet: {
        Args: { fixed_cost_sheet_id: string; reason: string }
        Returns: undefined
      }
      void_inspection: {
        Args: { inspection_id: string; reason: string }
        Returns: undefined
      }
      void_opening_payable: {
        Args: { payable_id: string; reason: string }
        Returns: undefined
      }
      void_opening_stock: {
        Args: { reason: string; stock_opening_id: string }
        Returns: undefined
      }
      void_order_payment: {
        Args: { payment_id: string; reason: string }
        Returns: undefined
      }
      void_order_return: {
        Args: { order_return_id: string; reason: string }
        Returns: undefined
      }
      void_pay_adjustment: {
        Args: { pay_adjustment_id: string; reason: string }
        Returns: undefined
      }
      void_payable_payment: {
        Args: { payable_payment_id: string; reason: string }
        Returns: undefined
      }
      void_purchase: { Args: { purchase_id: string; reason: string }; Returns: undefined }
      void_salary_adjustment: {
        Args: { reason: string; salary_adjustment_id: string }
        Returns: undefined
      }
      void_salary_payment: {
        Args: { reason: string; salary_payment_id: string }
        Returns: undefined
      }
      void_sale: { Args: { reason: string; sale_id: string }; Returns: undefined }
      void_sales_order: {
        Args: { reason: string; sales_order_id: string }
        Returns: undefined
      }
      void_sales_return: {
        Args: { reason: string; sales_return_id: string }
        Returns: undefined
      }
      void_sewing_card: {
        Args: { reason: string; sewing_card_id: string }
        Returns: undefined
      }
      void_staff_cash_advance: {
        Args: { cash_advance_movement_id: string; reason: string }
        Returns: undefined
      }
      void_stock_count: {
        Args: { reason: string; stock_count_id: string }
        Returns: undefined
      }
      void_supply_usage: {
        Args: { reason: string; supply_usage_id: string }
        Returns: undefined
      }
      void_wage_payment: {
        Args: { reason: string; wage_payment_id: string }
        Returns: undefined
      }
      void_work_order: {
        Args: { reason: string; work_order_id: string }
        Returns: undefined
      }
    }
    Enums: {
      amount_sort: 'newest' | 'oldest' | 'name' | 'amount'
      audit_action:
        | 'create'
        | 'update'
        | 'archive'
        | 'restore'
        | 'void'
        | 'permission'
        | 'delete'
      cash_account_kind: 'cash_drawer' | 'bank_account'
      cash_account_sort: 'name' | 'newest'
      cash_advance_kind: 'opening' | 'advance' | 'repayment' | 'write_off'
      cash_advance_sort: 'newest' | 'largest' | 'name'
      cash_advance_status: 'running' | 'settled'
      cash_category_kind: 'money_in' | 'money_out' | 'internal'
      cash_category_sort: 'name' | 'newest'
      cash_closing_sort: 'newest' | 'oldest' | 'difference'
      cash_closing_status: 'even' | 'unchecked' | 'checked' | 'voided'
      cash_entry_kind: 'money_in' | 'money_out' | 'transfer' | 'opening_balance'
      cost_basis: 'per_piece' | 'total'
      cost_gap:
        | 'price'
        | 'fabric'
        | 'supply'
        | 'cutting'
        | 'sewing'
        | 'finishing'
        | 'fixed_cost'
      cost_part:
        | 'fabric'
        | 'supply'
        | 'cutting'
        | 'sewing'
        | 'lining'
        | 'embroidery'
        | 'finishing'
        | 'other'
      cost_sort: 'newest' | 'code' | 'unit_cost' | 'reject_loss'
      cost_status: 'provisional' | 'final'
      customer_channel: 'reseller' | 'online' | 'store'
      customer_purchase_kind: 'order' | 'sale' | 'order_return' | 'sale_return'
      customer_purchase_sort: 'newest' | 'oldest' | 'total'
      customer_sort: 'last_bought' | 'name' | 'total' | 'unpaid' | 'newest'
      daily_summary_line:
        | 'sales'
        | 'sales_returns'
        | 'sales_orders'
        | 'pieces_cut'
        | 'pieces_sewn'
        | 'pieces_finished'
        | 'money_in'
        | 'money_out'
        | 'wage_additions'
        | 'wage_deductions'
        | 'wage_voids'
        | 'salary_additions'
        | 'salary_deductions'
        | 'salary_voids'
      daily_summary_part: 'sales' | 'orders' | 'production' | 'cash' | 'adjustments'
      deduction_decision: 'pending' | 'deduct' | 'waive'
      delivery_status: 'sent' | 'difference' | 'received' | 'voided'
      difference_settlement: 'back_at_sender' | 'accepted'
      document_type:
        | 'delivery_note'
        | 'receipt'
        | 'payment_slip'
        | 'purchase'
        | 'sewing_card'
        | 'stock_count'
        | 'cash_advance'
        | 'cash_entry'
        | 'payable_payment'
        | 'finishing_batch'
        | 'sales_order'
        | 'sales_return'
        | 'cash_closing'
        | 'order_return'
        | 'opening_material'
        | 'opening_payable'
      fabric_sort: 'code' | 'name' | 'stock' | 'last_purchase'
      fabric_unit: 'yard' | 'panel'
      finishing_batch_status: 'sent' | 'received' | 'voided'
      finishing_defect_sort: 'newest' | 'oldest' | 'code' | 'color' | 'size' | 'quantity'
      finishing_defect_status: 'in_repair' | 'returned' | 'rejected' | 'voided'
      finishing_rate_scope: 'base' | 'model'
      finishing_stage: 'at_finishing' | 'on_its_way' | 'finished'
      finishing_work_status: 'unpaid' | 'on_slip' | 'paid' | 'voided'
      fixed_cost_sheet_status: 'upcoming' | 'current' | 'past' | 'replaced' | 'voided'
      history_part:
        | 'products'
        | 'stock'
        | 'fabrics'
        | 'supplies'
        | 'purchases'
        | 'suppliers'
        | 'cutting'
        | 'sewing'
        | 'finishing'
        | 'wages'
        | 'sales'
        | 'deliveries'
        | 'orders'
        | 'money'
        | 'staff'
        | 'salaries'
        | 'settings'
        | 'problem_reports'
        | 'drafts'
      history_place: 'main' | 'detail' | 'effect' | 'hidden'
      history_sort: 'newest' | 'oldest'
      inspection_outcome: 'passed' | 'repair' | 'rejected'
      location_kind: 'fabric_warehouse' | 'finished_goods_warehouse' | 'store'
      location_sort: 'name' | 'newest' | 'oldest'
      master_status: 'in_use' | 'archived'
      money_source:
        | 'purchase'
        | 'cash_advance'
        | 'wage_payment'
        | 'cash_entry'
        | 'payable_payment'
        | 'salary_payment'
        | 'staff_cash_advance'
        | 'sales_order'
        | 'sale'
        | 'sales_return'
        | 'cash_closing'
        | 'order_refund'
      name_list:
        | 'fabric_types'
        | 'colors'
        | 'supply_types'
        | 'addition_kinds'
        | 'deduction_kinds'
      name_sort: 'name' | 'newest'
      notification_kind:
        | 'daily_summary'
        | 'pay_adjustment_recorded'
        | 'pay_adjustment_voided'
        | 'salary_adjustment_recorded'
        | 'salary_adjustment_voided'
        | 'wage_payment_undone'
        | 'wage_payment_voided'
        | 'salary_payment_voided'
        | 'problem_report_done'
      notification_sort: 'newest' | 'oldest'
      notification_status: 'unread' | 'read'
      order_payment_status: 'unpaid' | 'partly_paid' | 'paid'
      password_request_sort: 'newest' | 'oldest'
      password_request_status: 'waiting' | 'approved' | 'rejected' | 'used' | 'expired'
      pay_adjustment_status: 'waiting' | 'used' | 'voided'
      pay_direction: 'addition' | 'deduction'
      pay_item_kind:
        | 'cutting'
        | 'card'
        | 'finishing'
        | 'addition'
        | 'deduction'
        | 'defect'
        | 'cutting_deduction'
        | 'advance'
        | 'wage_correction'
        | 'wage_correction_deduction'
      pay_line_status: 'open' | 'unpaid' | 'paid' | 'voided'
      payable_sort: 'due' | 'remaining' | 'newest'
      payable_status: 'due_soon' | 'late' | 'not_due' | 'paid' | 'voided'
      payment_account_kind: 'bank' | 'e_wallet'
      payment_method: 'cash' | 'transfer' | 'qris'
      payroll_sort: 'name' | 'code' | 'transfer' | 'pieces'
      printed_paper: 'sewing_card' | 'work_order_card' | 'production_receipt'
      problem_report_sort: 'newest' | 'oldest'
      problem_report_source: 'app' | 'whatsapp' | 'daily_lead'
      problem_report_status: 'new' | 'in_progress' | 'done'
      product_gap: 'photo' | 'price'
      product_level: 'in_stock' | 'used_up' | 'not_stocked' | 'low'
      product_model_sort: 'newest' | 'oldest' | 'code' | 'pieces'
      product_model_status: 'in_use' | 'archived' | 'voided'
      product_sort: 'newest' | 'oldest' | 'code' | 'quantity'
      production_stage:
        | 'uncarded'
        | 'at_sewer'
        | 'to_inspect'
        | 'in_repair'
        | 'at_finishing'
        | 'on_its_way'
        | 'in_warehouse'
        | 'in_transit'
        | 'in_store'
      purchase_kind: 'fabric' | 'supply'
      purchase_payment: 'cash' | 'credit' | 'opening'
      purchase_sort: 'newest' | 'oldest' | 'quantity' | 'price'
      purchase_status: 'kept' | 'voided'
      quantity_sort: 'newest' | 'oldest' | 'code' | 'quantity'
      quantity_unit: 'yard' | 'meter' | 'centimeter' | 'panel'
      report_grouping:
        | 'day'
        | 'month'
        | 'place'
        | 'model'
        | 'document'
        | 'stage'
        | 'position'
        | 'worker'
        | 'payday'
        | 'advance'
        | 'category'
        | 'account'
        | 'fabric'
        | 'supply'
        | 'reason'
        | 'supplier'
        | 'kind'
      report_kind:
        | 'sales'
        | 'profit'
        | 'stock'
        | 'production'
        | 'wages'
        | 'cash'
        | 'materials'
        | 'rejects'
      reseller_sort: 'name' | 'newest' | 'unpaid'
      salary_line_kind:
        | 'base'
        | 'allowance'
        | 'fixed_deduction'
        | 'addition'
        | 'deduction'
      salary_sort: 'name' | 'amount'
      salary_status: 'unset' | 'unpaid' | 'paid'
      sale_sort: 'newest' | 'oldest' | 'total'
      sale_status: 'paid' | 'returned' | 'voided'
      sale_unit: 'color_set' | 'single_piece'
      sales_order_kind: 'regional' | 'online'
      sales_order_sort: 'newest' | 'oldest' | 'total' | 'customer'
      sales_order_status: 'new' | 'packed' | 'sent' | 'received' | 'voided'
      search_kind:
        | 'product'
        | 'work_order'
        | 'model_to_sew'
        | 'sewing_card'
        | 'worker'
        | 'cash_advance'
        | 'wage_payment'
        | 'fabric'
        | 'fabric_purchase'
        | 'supply'
        | 'supply_purchase'
        | 'supplier'
        | 'sales_order'
        | 'reseller'
        | 'delivery_note'
        | 'finishing_batch'
        | 'stock_count'
        | 'stock_opening'
        | 'staff'
        | 'sewing_workshop'
        | 'cutter'
        | 'location'
        | 'size'
        | 'cash_account'
        | 'reject_reason'
        | 'finishing_task'
        | 'fabric_type'
        | 'color'
        | 'supply_type'
        | 'staff_salary'
        | 'salary_payment'
        | 'sale'
        | 'sales_return'
        | 'cash_closing'
        | 'cash_entry'
        | 'payable_payment'
        | 'cash_category'
        | 'problem_report'
        | 'order_return'
        | 'customer'
        | 'fabric_opening'
        | 'supply_opening'
        | 'opening_payable'
      search_state: 'in_use' | 'archived' | 'voided' | 'closed'
      sellable_sort: 'best_selling' | 'newest' | 'code'
      sewing_card_sort: 'newest' | 'oldest' | 'model' | 'last_handed_in' | 'size'
      sewing_card_status: 'at_sewer' | 'incomplete' | 'handed_in' | 'voided' | 'late'
      sign_up_answer: 'allowed' | 'too_many_attempts' | 'unknown_brand' | 'username_taken'
      size_sort: 'place' | 'name'
      staff_permission: 'view_cost' | 'edit_price' | 'void_transaction' | 'view_salary'
      staff_role:
        | 'admin'
        | 'fabric_warehouse'
        | 'cutting'
        | 'sewing'
        | 'finishing'
        | 'cashier'
        | 'distribution'
        | 'finance'
      staff_sort: 'name' | 'newest' | 'oldest'
      staff_status: 'pending' | 'active' | 'closed'
      stock_count_sort: 'newest' | 'difference'
      stock_count_status: 'open' | 'finished' | 'voided'
      stock_difference_reason: 'lost' | 'damaged' | 'misrecorded' | 'other'
      stock_level: 'in_stock' | 'used_up'
      stock_sort: 'code' | 'quantity' | 'newest'
      stock_source:
        | 'production'
        | 'opening_stock'
        | 'stock_count'
        | 'delivery_note'
        | 'sales_order'
        | 'sale'
        | 'sales_return'
        | 'order_return'
      supplier_sort: 'name' | 'debt'
      supply_level: 'enough' | 'low' | 'used_up'
      supply_sort: 'name' | 'least_stock' | 'newest'
      supply_unit: 'roll' | 'piece' | 'pack' | 'dozen' | 'box' | 'kilogram' | 'meter'
      transaction_status: 'recorded' | 'voided'
      wage_level: 'easy' | 'medium' | 'hard'
      wage_rate_status: 'upcoming' | 'current' | 'past'
      waiting_kind:
        | 'staff_approval'
        | 'stock_count'
        | 'deduction'
        | 'incoming_delivery'
        | 'delivery_difference'
        | 'unpaid_wage'
        | 'password_request'
        | 'uncut_work_order'
        | 'unfilled_cut'
        | 'finishing_goods'
        | 'finishing_work'
        | 'unsent_order'
        | 'unpaid_salary'
        | 'cash_difference'
        | 'unclosed_drawer'
        | 'due_payable'
        | 'problem_report'
        | 'over_limit_order'
        | 'uncarded_cut'
        | 'low_goods'
        | 'low_supplies'
        | 'late_sewing'
        | 'uninspected_cards'
      work_kind: 'cutting' | 'sewing' | 'finishing' | 'samples'
      work_order_sort: 'uncut_first' | 'newest' | 'oldest' | 'code'
      work_order_status: 'uncut' | 'cut' | 'voided'
      worker_resemblance: 'name' | 'account_number'
      worker_sort: 'code' | 'name' | 'newest' | 'largest_advance'
    }
    CompositeTypes: {
      move_result: {
        problems: Json | null
        moved: Json | null
        left_behind: Json | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      amount_sort: ['newest', 'oldest', 'name', 'amount'],
      audit_action: [
        'create',
        'update',
        'archive',
        'restore',
        'void',
        'permission',
        'delete',
      ],
      cash_account_kind: ['cash_drawer', 'bank_account'],
      cash_account_sort: ['name', 'newest'],
      cash_advance_kind: ['opening', 'advance', 'repayment', 'write_off'],
      cash_advance_sort: ['newest', 'largest', 'name'],
      cash_advance_status: ['running', 'settled'],
      cash_category_kind: ['money_in', 'money_out', 'internal'],
      cash_category_sort: ['name', 'newest'],
      cash_closing_sort: ['newest', 'oldest', 'difference'],
      cash_closing_status: ['even', 'unchecked', 'checked', 'voided'],
      cash_entry_kind: ['money_in', 'money_out', 'transfer', 'opening_balance'],
      cost_basis: ['per_piece', 'total'],
      cost_gap: [
        'price',
        'fabric',
        'supply',
        'cutting',
        'sewing',
        'finishing',
        'fixed_cost',
      ],
      cost_part: [
        'fabric',
        'supply',
        'cutting',
        'sewing',
        'lining',
        'embroidery',
        'finishing',
        'other',
      ],
      cost_sort: ['newest', 'code', 'unit_cost', 'reject_loss'],
      cost_status: ['provisional', 'final'],
      customer_channel: ['reseller', 'online', 'store'],
      customer_purchase_kind: ['order', 'sale', 'order_return', 'sale_return'],
      customer_purchase_sort: ['newest', 'oldest', 'total'],
      customer_sort: ['last_bought', 'name', 'total', 'unpaid', 'newest'],
      daily_summary_line: [
        'sales',
        'sales_returns',
        'sales_orders',
        'pieces_cut',
        'pieces_sewn',
        'pieces_finished',
        'money_in',
        'money_out',
        'wage_additions',
        'wage_deductions',
        'wage_voids',
        'salary_additions',
        'salary_deductions',
        'salary_voids',
      ],
      daily_summary_part: ['sales', 'orders', 'production', 'cash', 'adjustments'],
      deduction_decision: ['pending', 'deduct', 'waive'],
      delivery_status: ['sent', 'difference', 'received', 'voided'],
      difference_settlement: ['back_at_sender', 'accepted'],
      document_type: [
        'delivery_note',
        'receipt',
        'payment_slip',
        'purchase',
        'sewing_card',
        'stock_count',
        'cash_advance',
        'cash_entry',
        'payable_payment',
        'finishing_batch',
        'sales_order',
        'sales_return',
        'cash_closing',
        'order_return',
        'opening_material',
        'opening_payable',
      ],
      fabric_sort: ['code', 'name', 'stock', 'last_purchase'],
      fabric_unit: ['yard', 'panel'],
      finishing_batch_status: ['sent', 'received', 'voided'],
      finishing_defect_sort: ['newest', 'oldest', 'code', 'color', 'size', 'quantity'],
      finishing_defect_status: ['in_repair', 'returned', 'rejected', 'voided'],
      finishing_rate_scope: ['base', 'model'],
      finishing_stage: ['at_finishing', 'on_its_way', 'finished'],
      finishing_work_status: ['unpaid', 'on_slip', 'paid', 'voided'],
      fixed_cost_sheet_status: ['upcoming', 'current', 'past', 'replaced', 'voided'],
      history_part: [
        'products',
        'stock',
        'fabrics',
        'supplies',
        'purchases',
        'suppliers',
        'cutting',
        'sewing',
        'finishing',
        'wages',
        'sales',
        'deliveries',
        'orders',
        'money',
        'staff',
        'salaries',
        'settings',
        'problem_reports',
        'drafts',
      ],
      history_place: ['main', 'detail', 'effect', 'hidden'],
      history_sort: ['newest', 'oldest'],
      inspection_outcome: ['passed', 'repair', 'rejected'],
      location_kind: ['fabric_warehouse', 'finished_goods_warehouse', 'store'],
      location_sort: ['name', 'newest', 'oldest'],
      master_status: ['in_use', 'archived'],
      money_source: [
        'purchase',
        'cash_advance',
        'wage_payment',
        'cash_entry',
        'payable_payment',
        'salary_payment',
        'staff_cash_advance',
        'sales_order',
        'sale',
        'sales_return',
        'cash_closing',
        'order_refund',
      ],
      name_list: [
        'fabric_types',
        'colors',
        'supply_types',
        'addition_kinds',
        'deduction_kinds',
      ],
      name_sort: ['name', 'newest'],
      notification_kind: [
        'daily_summary',
        'pay_adjustment_recorded',
        'pay_adjustment_voided',
        'salary_adjustment_recorded',
        'salary_adjustment_voided',
        'wage_payment_undone',
        'wage_payment_voided',
        'salary_payment_voided',
        'problem_report_done',
      ],
      notification_sort: ['newest', 'oldest'],
      notification_status: ['unread', 'read'],
      order_payment_status: ['unpaid', 'partly_paid', 'paid'],
      password_request_sort: ['newest', 'oldest'],
      password_request_status: ['waiting', 'approved', 'rejected', 'used', 'expired'],
      pay_adjustment_status: ['waiting', 'used', 'voided'],
      pay_direction: ['addition', 'deduction'],
      pay_item_kind: [
        'cutting',
        'card',
        'finishing',
        'addition',
        'deduction',
        'defect',
        'cutting_deduction',
        'advance',
        'wage_correction',
        'wage_correction_deduction',
      ],
      pay_line_status: ['open', 'unpaid', 'paid', 'voided'],
      payable_sort: ['due', 'remaining', 'newest'],
      payable_status: ['due_soon', 'late', 'not_due', 'paid', 'voided'],
      payment_account_kind: ['bank', 'e_wallet'],
      payment_method: ['cash', 'transfer', 'qris'],
      payroll_sort: ['name', 'code', 'transfer', 'pieces'],
      printed_paper: ['sewing_card', 'work_order_card', 'production_receipt'],
      problem_report_sort: ['newest', 'oldest'],
      problem_report_source: ['app', 'whatsapp', 'daily_lead'],
      problem_report_status: ['new', 'in_progress', 'done'],
      product_gap: ['photo', 'price'],
      product_level: ['in_stock', 'used_up', 'not_stocked', 'low'],
      product_model_sort: ['newest', 'oldest', 'code', 'pieces'],
      product_model_status: ['in_use', 'archived', 'voided'],
      product_sort: ['newest', 'oldest', 'code', 'quantity'],
      production_stage: [
        'uncarded',
        'at_sewer',
        'to_inspect',
        'in_repair',
        'at_finishing',
        'on_its_way',
        'in_warehouse',
        'in_transit',
        'in_store',
      ],
      purchase_kind: ['fabric', 'supply'],
      purchase_payment: ['cash', 'credit', 'opening'],
      purchase_sort: ['newest', 'oldest', 'quantity', 'price'],
      purchase_status: ['kept', 'voided'],
      quantity_sort: ['newest', 'oldest', 'code', 'quantity'],
      quantity_unit: ['yard', 'meter', 'centimeter', 'panel'],
      report_grouping: [
        'day',
        'month',
        'place',
        'model',
        'document',
        'stage',
        'position',
        'worker',
        'payday',
        'advance',
        'category',
        'account',
        'fabric',
        'supply',
        'reason',
        'supplier',
        'kind',
      ],
      report_kind: [
        'sales',
        'profit',
        'stock',
        'production',
        'wages',
        'cash',
        'materials',
        'rejects',
      ],
      reseller_sort: ['name', 'newest', 'unpaid'],
      salary_line_kind: ['base', 'allowance', 'fixed_deduction', 'addition', 'deduction'],
      salary_sort: ['name', 'amount'],
      salary_status: ['unset', 'unpaid', 'paid'],
      sale_sort: ['newest', 'oldest', 'total'],
      sale_status: ['paid', 'returned', 'voided'],
      sale_unit: ['color_set', 'single_piece'],
      sales_order_kind: ['regional', 'online'],
      sales_order_sort: ['newest', 'oldest', 'total', 'customer'],
      sales_order_status: ['new', 'packed', 'sent', 'received', 'voided'],
      search_kind: [
        'product',
        'work_order',
        'model_to_sew',
        'sewing_card',
        'worker',
        'cash_advance',
        'wage_payment',
        'fabric',
        'fabric_purchase',
        'supply',
        'supply_purchase',
        'supplier',
        'sales_order',
        'reseller',
        'delivery_note',
        'finishing_batch',
        'stock_count',
        'stock_opening',
        'staff',
        'sewing_workshop',
        'cutter',
        'location',
        'size',
        'cash_account',
        'reject_reason',
        'finishing_task',
        'fabric_type',
        'color',
        'supply_type',
        'staff_salary',
        'salary_payment',
        'sale',
        'sales_return',
        'cash_closing',
        'cash_entry',
        'payable_payment',
        'cash_category',
        'problem_report',
        'order_return',
        'customer',
        'fabric_opening',
        'supply_opening',
        'opening_payable',
      ],
      search_state: ['in_use', 'archived', 'voided', 'closed'],
      sellable_sort: ['best_selling', 'newest', 'code'],
      sewing_card_sort: ['newest', 'oldest', 'model', 'last_handed_in', 'size'],
      sewing_card_status: ['at_sewer', 'incomplete', 'handed_in', 'voided', 'late'],
      sign_up_answer: ['allowed', 'too_many_attempts', 'unknown_brand', 'username_taken'],
      size_sort: ['place', 'name'],
      staff_permission: ['view_cost', 'edit_price', 'void_transaction', 'view_salary'],
      staff_role: [
        'admin',
        'fabric_warehouse',
        'cutting',
        'sewing',
        'finishing',
        'cashier',
        'distribution',
        'finance',
      ],
      staff_sort: ['name', 'newest', 'oldest'],
      staff_status: ['pending', 'active', 'closed'],
      stock_count_sort: ['newest', 'difference'],
      stock_count_status: ['open', 'finished', 'voided'],
      stock_difference_reason: ['lost', 'damaged', 'misrecorded', 'other'],
      stock_level: ['in_stock', 'used_up'],
      stock_sort: ['code', 'quantity', 'newest'],
      stock_source: [
        'production',
        'opening_stock',
        'stock_count',
        'delivery_note',
        'sales_order',
        'sale',
        'sales_return',
        'order_return',
      ],
      supplier_sort: ['name', 'debt'],
      supply_level: ['enough', 'low', 'used_up'],
      supply_sort: ['name', 'least_stock', 'newest'],
      supply_unit: ['roll', 'piece', 'pack', 'dozen', 'box', 'kilogram', 'meter'],
      transaction_status: ['recorded', 'voided'],
      wage_level: ['easy', 'medium', 'hard'],
      wage_rate_status: ['upcoming', 'current', 'past'],
      waiting_kind: [
        'staff_approval',
        'stock_count',
        'deduction',
        'incoming_delivery',
        'delivery_difference',
        'unpaid_wage',
        'password_request',
        'uncut_work_order',
        'unfilled_cut',
        'finishing_goods',
        'finishing_work',
        'unsent_order',
        'unpaid_salary',
        'cash_difference',
        'unclosed_drawer',
        'due_payable',
        'problem_report',
        'over_limit_order',
        'uncarded_cut',
        'low_goods',
        'low_supplies',
        'late_sewing',
        'uninspected_cards',
      ],
      work_kind: ['cutting', 'sewing', 'finishing', 'samples'],
      work_order_sort: ['uncut_first', 'newest', 'oldest', 'code'],
      work_order_status: ['uncut', 'cut', 'voided'],
      worker_resemblance: ['name', 'account_number'],
      worker_sort: ['code', 'name', 'newest', 'largest_advance'],
    },
  },
} as const
