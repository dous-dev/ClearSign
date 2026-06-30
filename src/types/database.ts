export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AnalysisStatus = "pending" | "processing" | "completed" | "failed";

export interface Database {
  public: {
    Tables: {
      document_analyses: {
        Row: {
          id: string;
          user_id: string | null;
          file_name: string;
          file_size_bytes: number;
          storage_path: string | null;
          raw_text_preview: string | null;
          analysis_result: AnalysisResult | null;
          status: AnalysisStatus;
          error_message: string | null;
          is_saved: boolean;
          created_at: string;
          updated_at: string;
          expires_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          file_name: string;
          file_size_bytes: number;
          storage_path?: string | null;
          raw_text_preview?: string | null;
          analysis_result?: AnalysisResult | null;
          status?: AnalysisStatus;
          error_message?: string | null;
          is_saved?: boolean;
          created_at?: string;
          updated_at?: string;
          expires_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          file_name?: string;
          file_size_bytes?: number;
          storage_path?: string | null;
          raw_text_preview?: string | null;
          analysis_result?: AnalysisResult | null;
          status?: AnalysisStatus;
          error_message?: string | null;
          is_saved?: boolean;
          created_at?: string;
          updated_at?: string;
          expires_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "document_analyses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      analysis_status: AnalysisStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

export interface AnalysisResult {
  summary: string;
  document_type: string;
  overall_risk_level: "low" | "medium" | "high" | "critical";
  pros: Pro[];
  red_flags: RedFlag[];
  hidden_costs: HiddenCost[];
  recommended_actions: string[];
  analyzed_at: string;
}

export interface Pro {
  title: string;
  description: string;
}

export interface RedFlag {
  title: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  quote: string;
  recommendation: string;
}

export interface HiddenCost {
  title: string;
  description: string;
  estimated_impact: string;
  quote: string;
}
