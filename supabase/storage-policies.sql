-- ============================================================
-- ClearSign AI – Supabase Storage: Bucket & RLS Policies
-- Run this AFTER schema.sql in the SQL Editor
-- ============================================================


-- ============================================================
-- STEP 1: Create the Storage Bucket
-- Do this in: Supabase Dashboard → Storage → New Bucket
-- OR run the SQL below (requires Supabase Storage extension)
-- ============================================================

-- Bucket name: "documents"
-- Settings:
--   ✅ Private bucket (NOT public – legal docs must never be publicly accessible)
--   Max file size: 10 MB
--   Allowed MIME types: application/pdf

-- If using SQL (advanced):
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  FALSE,                     -- CRITICAL: Private bucket
  10485760,                  -- 10 MB limit
  ARRAY['application/pdf']   -- PDFs only
)
ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- STEP 2: Storage RLS Policies
-- ============================================================

-- POLICY: Authenticated users can upload to their own folder
CREATE POLICY "Authenticated users can upload their own documents"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND (
      -- Saved documents: saved/{user_id}/{analysis_id}/filename.pdf
      name LIKE 'saved/' || auth.uid()::text || '/%'
    )
  );

-- POLICY: Server (Service Role) can upload to temp folder
-- Temp uploads are handled exclusively by Server Actions using SUPABASE_SERVICE_ROLE_KEY
-- Temp path format: temp/{analysis_id}/filename.pdf
CREATE POLICY "Service role can upload temp documents"
  ON storage.objects
  FOR INSERT
  TO service_role
  WITH CHECK (
    bucket_id = 'documents'
    AND name LIKE 'temp/%'
  );

-- POLICY: Authenticated users can download only their own saved documents
CREATE POLICY "Users can view their own saved documents"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND name LIKE 'saved/' || auth.uid()::text || '/%'
  );

-- POLICY: Service role can read all documents (for processing)
CREATE POLICY "Service role can read all documents"
  ON storage.objects
  FOR SELECT
  TO service_role
  USING (bucket_id = 'documents');

-- POLICY: Service role can delete all documents (for cleanup jobs)
CREATE POLICY "Service role can delete all documents"
  ON storage.objects
  FOR DELETE
  TO service_role
  USING (bucket_id = 'documents');

-- POLICY: Authenticated users can delete only their own saved documents
CREATE POLICY "Users can delete their own saved documents"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND name LIKE 'saved/' || auth.uid()::text || '/%'
  );
