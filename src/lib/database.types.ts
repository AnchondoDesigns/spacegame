/**
 * Hand-written database types matching the Supabase schema defined in
 * supabase/migrations/0001_init.sql. Mirrors the Supabase-generated shape so it
 * can be passed to `createClient<Database>(...)`.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          role: UserRole;
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: UserRole;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          role?: UserRole;
          avatar_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string | null;
          icon: string | null;
          color: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string | null;
          icon?: string | null;
          color?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string | null;
          icon?: string | null;
          color?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      resources: {
        Row: {
          id: string;
          category_id: string | null;
          title: string;
          type: ResourceType;
          url: string | null;
          summary: string | null;
          body_markdown: string | null;
          estimated_minutes: number;
          tags: string[];
          file_path: string | null;
          is_published: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          title: string;
          type?: ResourceType;
          url?: string | null;
          summary?: string | null;
          body_markdown?: string | null;
          estimated_minutes?: number;
          tags?: string[];
          file_path?: string | null;
          is_published?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string | null;
          title?: string;
          type?: ResourceType;
          url?: string | null;
          summary?: string | null;
          body_markdown?: string | null;
          estimated_minutes?: number;
          tags?: string[];
          file_path?: string | null;
          is_published?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resources_category_id_fkey";
            columns: ["category_id"];
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resources_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      training_logs: {
        Row: {
          id: string;
          user_id: string;
          training_week: string;
          resource_id: string | null;
          custom_resource_title: string | null;
          description: string;
          minutes_spent: number;
          signature_name: string;
          signed_at: string;
          status: LogStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          training_week: string;
          resource_id?: string | null;
          custom_resource_title?: string | null;
          description: string;
          minutes_spent?: number;
          signature_name: string;
          signed_at?: string;
          status?: LogStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          training_week?: string;
          resource_id?: string | null;
          custom_resource_title?: string | null;
          description?: string;
          minutes_spent?: number;
          signature_name?: string;
          signed_at?: string;
          status?: LogStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "training_logs_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "training_logs_resource_id_fkey";
            columns: ["resource_id"];
            referencedRelation: "resources";
            referencedColumns: ["id"];
          }
        ];
      };
      log_reviews: {
        Row: {
          id: string;
          log_id: string;
          reviewer_id: string;
          note: string | null;
          acknowledged_at: string;
        };
        Insert: {
          id?: string;
          log_id: string;
          reviewer_id: string;
          note?: string | null;
          acknowledged_at?: string;
        };
        Update: {
          id?: string;
          log_id?: string;
          reviewer_id?: string;
          note?: string | null;
          acknowledged_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "log_reviews_log_id_fkey";
            columns: ["log_id"];
            referencedRelation: "training_logs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "log_reviews_reviewer_id_fkey";
            columns: ["reviewer_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_manager: {
        Args: { uid: string };
        Returns: boolean;
      };
      current_training_week: {
        Args: Record<string, never>;
        Returns: string;
      };
      handle_new_user: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      set_updated_at: {
        Args: Record<string, never>;
        Returns: unknown;
      };
    };
    Enums: {
      user_role: UserRole;
      resource_type: ResourceType;
      log_status: LogStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};

// ---------------------------------------------------------------------------
// Enum aliases
// ---------------------------------------------------------------------------
export type UserRole = "staff" | "manager";
export type ResourceType = "article" | "video" | "link" | "document";
export type LogStatus = "submitted";

// ---------------------------------------------------------------------------
// Convenience row aliases
// ---------------------------------------------------------------------------
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileInsert = Database["public"]["Tables"]["profiles"]["Insert"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type CategoryInsert = Database["public"]["Tables"]["categories"]["Insert"];
export type CategoryUpdate = Database["public"]["Tables"]["categories"]["Update"];

export type Resource = Database["public"]["Tables"]["resources"]["Row"];
export type ResourceInsert = Database["public"]["Tables"]["resources"]["Insert"];
export type ResourceUpdate = Database["public"]["Tables"]["resources"]["Update"];

export type TrainingLog = Database["public"]["Tables"]["training_logs"]["Row"];
export type TrainingLogInsert = Database["public"]["Tables"]["training_logs"]["Insert"];
export type TrainingLogUpdate = Database["public"]["Tables"]["training_logs"]["Update"];

export type LogReview = Database["public"]["Tables"]["log_reviews"]["Row"];
export type LogReviewInsert = Database["public"]["Tables"]["log_reviews"]["Insert"];
export type LogReviewUpdate = Database["public"]["Tables"]["log_reviews"]["Update"];
