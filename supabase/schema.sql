-- ============================================================
-- ClearSign AI – Supabase Database Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- Execute sections in order: 1 → 2 → 3 → 4
-- ============================================================


-- ============================================================
-- SECTION 1: EXTENSIONS & TYPES
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Analysis status enum
CREATE TYPE analysis_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed'
);

-- Risk level enum
CREATE TYPE risk_level AS ENUM (
  'low',
  'medium',
  'high',
  'critical'
);


-- ============================================================
-- SECTION 2: CORE TABLE – document_analyses
-- ============================================================

CREATE TABLE IF NOT EXISTS public.document_analyses (
  -- Primary identifier
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Nullable: anonymous users can analyze without an account
  user_id           UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Document metadata
  file_name         TEXT NOT NULL,
  file_size_bytes   INTEGER NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760), -- Max 10MB

  -- Storage path in Supabase Storage bucket (NULL if never saved)
  -- Format: "temp/{analysis_id}/{file_name}" or "saved/{user_id}/{analysis_id}/{file_name}"
  storage_path      TEXT,

  -- First 500 chars of extracted text (for UI preview purposes only)
  raw_text_preview  TEXT,

  -- Full AI analysis result stored as JSONB (AnalysisResult type)
  analysis_result   JSONB,

  -- Processing state machine
  status            analysis_status NOT NULL DEFAULT 'pending',
  error_message     TEXT,

  -- Privacy control: user must explicitly opt-in to save permanently
  is_saved          BOOLEAN NOT NULL DEFAULT FALSE,

  -- Timestamps
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Auto-expiry: set automatically by trigger; NULL if is_saved = TRUE
  expires_at        TIMESTAMPTZ
);

-- Index for fast user history queries
CREATE INDEX IF NOT EXISTS idx_document_analyses_user_id
  ON public.document_analyses(user_id)
  WHERE user_id IS NOT NULL;

-- Index for scheduled cleanup job (find expired records)
CREATE INDEX IF NOT EXISTS idx_document_analyses_expires_at
  ON public.document_analyses(expires_at)
  WHERE expires_at IS NOT NULL AND is_saved = FALSE;

-- Index for status filtering
CREATE INDEX IF NOT EXISTS idx_document_analyses_status
  ON public.document_analyses(status);

-- Auto-update the updated_at timestamp on any row change
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_document_analyses_updated_at
  BEFORE UPDATE ON public.document_analyses
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-set expires_at: 24h TTL for non-saved records, NULL for saved records
CREATE OR REPLACE FUNCTION public.handle_expires_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_saved = FALSE THEN
    NEW.expires_at = NEW.created_at + INTERVAL '24 hours';
  ELSE
    NEW.expires_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_document_analyses_expires_at
  BEFORE INSERT OR UPDATE OF is_saved ON public.document_analyses
  FOR EACH ROW EXECUTE FUNCTION public.handle_expires_at();


-- ============================================================
-- SECTION 3: ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS – no data is accessible without explicit policies
ALTER TABLE public.document_analyses ENABLE ROW LEVEL SECURITY;

-- POLICY 1: Authenticated users can INSERT their own records
CREATE POLICY "Users can create their own analyses"
  ON public.document_analyses
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- POLICY 2: Anonymous users can INSERT with NULL user_id
CREATE POLICY "Anonymous users can create analyses"
  ON public.document_analyses
  FOR INSERT
  TO anon
  WITH CHECK (user_id IS NULL);

-- POLICY 3: Authenticated users can only SELECT their own records
CREATE POLICY "Users can view their own analyses"
  ON public.document_analyses
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- POLICY 4: Authenticated users can UPDATE only their own records
CREATE POLICY "Users can update their own analyses"
  ON public.document_analyses
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- POLICY 5: Authenticated users can DELETE only their own records
CREATE POLICY "Users can delete their own analyses"
  ON public.document_analyses
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- POLICY 6: Service Role bypasses all RLS (for cleanup jobs and Server Actions)
-- NOTE: Service Role key inherently bypasses RLS; this comment documents intent.
-- The SUPABASE_SERVICE_ROLE_KEY in .env.local provides this access level.


-- ============================================================
-- SECTION 4: SCHEDULED CLEANUP FUNCTION
-- Uses pg_cron (enable via Supabase Dashboard → Database → Extensions)
-- ============================================================

-- Function to clean up expired, non-saved records
CREATE OR REPLACE FUNCTION public.cleanup_expired_analyses()
RETURNS void AS $$
BEGIN
  -- Soft log before deletion (useful for debugging)
  RAISE NOTICE 'Cleaning up expired analyses older than NOW()';

  DELETE FROM public.document_analyses
  WHERE
    is_saved = FALSE
    AND expires_at IS NOT NULL
    AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Schedule cleanup every hour (requires pg_cron extension)
-- Uncomment after enabling pg_cron in Supabase Dashboard:
/*
SELECT cron.schedule(
  'cleanup-expired-analyses',
  '0 * * * *',  -- Every hour
  'SELECT public.cleanup_expired_analyses();'
);
*/
