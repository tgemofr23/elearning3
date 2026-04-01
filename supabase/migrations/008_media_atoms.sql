-- Migration 008: Add audio_capsule and image_capsule atom types + media storage bucket

-- Add new types to the atom_type enum
ALTER TYPE atom_type ADD VALUE IF NOT EXISTS 'audio_capsule';
ALTER TYPE atom_type ADD VALUE IF NOT EXISTS 'image_capsule';

-- Create the Supabase Storage bucket for media files (images and audio)
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Anyone can read media files (learners need to access them in sessions)
CREATE POLICY "Public media read" ON storage.objects
  FOR SELECT USING (bucket_id = 'media');

-- Policy: Only admins can upload media files
CREATE POLICY "Admin media upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'media' AND
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Only admins can delete media files
CREATE POLICY "Admin media delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'media' AND
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
