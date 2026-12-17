-- ==============================================================================
-- Lesson media library
-- Stores reusable media assets (images, audio, video) per lesson (class).
-- Exercise content keeps storing only public URLs, so exercises can reuse the
-- same asset without uploading it again.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.lesson_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_class UUID NOT NULL REFERENCES public.class(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('image', 'audio', 'video')),
  mime_type TEXT,
  size BIGINT,
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lesson_media_class
  ON public.lesson_media(id_class);

CREATE UNIQUE INDEX IF NOT EXISTS unique_lesson_media_class_url
  ON public.lesson_media(id_class, url);

ALTER TABLE public.lesson_media ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read access to authenticated users on lesson_media" ON public.lesson_media;
DROP POLICY IF EXISTS "Allow write access to admins on lesson_media" ON public.lesson_media;

CREATE POLICY "Allow read access to authenticated users on lesson_media"
ON public.lesson_media FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow write access to admins on lesson_media"
ON public.lesson_media FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'::public.roles
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'::public.roles
  )
);

-- ==============================================================================
-- NOTE: Files are uploaded to the existing public bucket `exercise-assets`
-- under the `media/` folder. Make sure that bucket already exists
-- (it is already used by exercises, rewards and games).
-- ==============================================================================
