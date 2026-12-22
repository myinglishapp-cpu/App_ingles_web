-- ==============================================================================
-- Local Supabase schema for App_ingles_web
-- Reconstructed from src/types/database.types.ts and src/lib/queries/*.sql.
-- Intended for local development/testing only (supabase start / db reset).
-- ==============================================================================

-- Extensions -------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Enums ------------------------------------------------------------------------
CREATE TYPE public.roles AS ENUM ('student', 'admin');
CREATE TYPE public.difficulty_levels AS ENUM ('low', 'medium', 'hard');
CREATE TYPE public.class_type AS ENUM ('mix', 'write', 'read', 'speak');
CREATE TYPE public.lesson_type AS ENUM (
  'speak',
  'write_word',
  'image_gallery',
  'reading_quiz',
  'video_session',
  'type_answer',
  'complete_word',
  'say_word',
  'audio_session',
  'match_names',
  'match_words',
  'overview_session',
  'identify_picture'
);
CREATE TYPE public.goal_type AS ENUM (
  'points',
  'lesson',
  'time',
  'classes',
  'collection',
  'streak',
  'approvals',
  'ranking',
  'hearts'
);
CREATE TYPE public.plan_status AS ENUM ('active', 'canceled', 'past_due');
CREATE TYPE public.resource_type AS ENUM ('video', 'audio');
CREATE TYPE public.reward_type AS ENUM ('gif', 'sticker');
CREATE TYPE public.game_type AS ENUM ('write', 'listen', 'speak', 'mix');

-- Core tables ------------------------------------------------------------------
CREATE TABLE public.grade (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  abbreviation TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  avatar_url TEXT,
  edad INTEGER,
  role public.roles DEFAULT 'student',
  total_exp INTEGER NOT NULL DEFAULT 0,
  current_hearts INTEGER NOT NULL DEFAULT 5,
  max_hearts INTEGER NOT NULL DEFAULT 5,
  last_heart_loss TIMESTAMPTZ,
  is_premium BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.course (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_grade UUID NOT NULL REFERENCES public.grade(id),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.unit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_course UUID NOT NULL REFERENCES public.course(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  difficulty public.difficulty_levels NOT NULL DEFAULT 'low',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ,
  CONSTRAINT unique_order_per_course UNIQUE (id_course, order_index) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE public.class (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_unit UUID NOT NULL REFERENCES public.unit(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  type public.class_type NOT NULL DEFAULT 'mix',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ,
  CONSTRAINT unique_order_per_unit UNIQUE (id_unit, order_index) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE public.exercise (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_class UUID NOT NULL REFERENCES public.class(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  type public.lesson_type NOT NULL DEFAULT 'overview_session',
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  order_index INTEGER NOT NULL,
  points_reward INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.resource (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_exercise UUID NOT NULL REFERENCES public.exercise(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  type public.resource_type,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.lesson_media (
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

CREATE INDEX idx_lesson_media_class ON public.lesson_media(id_class);
CREATE UNIQUE INDEX unique_lesson_media_class_url ON public.lesson_media(id_class, url);

-- Plans / students -------------------------------------------------------------
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  price NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.plan_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_plan UUID REFERENCES public.plans(id),
  id_student_profile UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  external_suscription_id TEXT NOT NULL,
  status public.plan_status,
  current_period_end TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.grade_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_grade UUID REFERENCES public.grade(id),
  id_student_profile UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  enrollment_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.course_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_course UUID REFERENCES public.course(id) ON DELETE CASCADE,
  id_student_profile UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  has_complete BOOLEAN DEFAULT false,
  overall_progress_percentage NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.class_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_class UUID REFERENCES public.class(id) ON DELETE CASCADE,
  id_student_profile UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_completed BOOLEAN DEFAULT false,
  stars INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.exercise_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_exercise UUID REFERENCES public.exercise(id) ON DELETE CASCADE,
  id_student_profile UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER DEFAULT 0,
  is_complete BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.daily_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_student_profile UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  activity_date DATE DEFAULT CURRENT_DATE
);

CREATE TABLE public.streak_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_student_profile UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_activity_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.ad_reward_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_student_profile UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reward_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Goals / rewards --------------------------------------------------------------
CREATE TABLE public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  type public.goal_type NOT NULL,
  validation JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.goal_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_goal UUID REFERENCES public.goals(id) ON DELETE CASCADE,
  id_student_profile UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.reward (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_goal UUID UNIQUE REFERENCES public.goals(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  type public.reward_type NOT NULL DEFAULT 'gif',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE public.reward_student (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_reward UUID REFERENCES public.reward(id) ON DELETE CASCADE,
  id_student_profile UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

-- Games ------------------------------------------------------------------------
CREATE TABLE public.games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  type public.game_type NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.exercise_game (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_game UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  content JSONB NOT NULL,
  order_index INTEGER NOT NULL,
  points_reward INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.game_student_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_student_profile UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  id_game UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  time_spent INTEGER,
  answers_summary JSONB,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.game_room (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code TEXT NOT NULL UNIQUE,
  id_game UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'waiting',
  current_question_index INTEGER NOT NULL DEFAULT 0,
  settings JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Functions / RPCs -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_class_and_order(
  p_class_id UUID,
  p_name TEXT,
  p_type TEXT,
  p_new_order_index INTEGER
) RETURNS void AS $$
DECLARE
  v_unit_id UUID;
  v_old_order_index INTEGER;
BEGIN
  SELECT id_unit, order_index INTO v_unit_id, v_old_order_index
  FROM public.class
  WHERE id = p_class_id;

  IF v_unit_id IS NULL THEN
    RAISE EXCEPTION 'Class with ID % not found', p_class_id;
  END IF;

  IF v_old_order_index <> p_new_order_index THEN
    IF v_old_order_index < p_new_order_index THEN
      UPDATE public.class
      SET order_index = order_index - 1
      WHERE id_unit = v_unit_id
        AND order_index > v_old_order_index
        AND order_index <= p_new_order_index;
    ELSE
      UPDATE public.class
      SET order_index = order_index + 1
      WHERE id_unit = v_unit_id
        AND order_index >= p_new_order_index
        AND order_index < v_old_order_index;
    END IF;
  END IF;

  UPDATE public.class
  SET name = p_name,
      type = p_type::public.class_type,
      order_index = p_new_order_index,
      updated_at = now()
  WHERE id = p_class_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.delete_class(class_id UUID, unit_id UUID)
RETURNS void AS $$
DECLARE
  v_order INTEGER;
BEGIN
  SELECT order_index INTO v_order FROM public.class WHERE id = class_id;
  DELETE FROM public.class WHERE id = class_id;
  UPDATE public.class
  SET order_index = order_index - 1
  WHERE id_unit = unit_id AND order_index > v_order;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.swap_unit_order_trigger()
RETURNS TRIGGER AS $$
DECLARE
  v_max_order INTEGER;
  v_target_unit_id UUID;
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF OLD.order_index IS NOT DISTINCT FROM NEW.order_index THEN
    RETURN NEW;
  END IF;

  IF OLD.id_course IS DISTINCT FROM NEW.id_course THEN
    RETURN NEW;
  END IF;

  IF NEW.order_index < 1 THEN
    NEW.order_index := 1;
  END IF;

  SELECT COALESCE(MAX(order_index), 1)
  INTO v_max_order
  FROM public.unit
  WHERE id_course = NEW.id_course;

  IF NEW.order_index > v_max_order THEN
    NEW.order_index := v_max_order;
  END IF;

  IF NEW.order_index = OLD.order_index THEN
    RETURN NEW;
  END IF;

  SELECT id
  INTO v_target_unit_id
  FROM public.unit
  WHERE id_course = NEW.id_course
    AND order_index = NEW.order_index
    AND id <> NEW.id
  LIMIT 1;

  IF v_target_unit_id IS NOT NULL THEN
    UPDATE public.unit
    SET order_index = OLD.order_index,
        updated_at = NOW()
    WHERE id = v_target_unit_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_swap_unit_order
BEFORE UPDATE OF order_index ON public.unit
FOR EACH ROW
EXECUTE FUNCTION public.swap_unit_order_trigger();

-- Row Level Security -----------------------------------------------------------
-- Local development policies: allow authenticated users full access to app
-- tables, except lesson_media which mirrors the production admin policy.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'grade', 'profiles', 'course', 'unit', 'class', 'exercise', 'resource',
    'plans', 'plan_student', 'grade_student', 'course_student', 'class_student',
    'exercise_student', 'daily_activity', 'streak_student', 'ad_reward_log',
    'goals', 'goal_student', 'reward', 'reward_student',
    'games', 'exercise_game', 'game_student_log', 'game_room'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "local_authenticated_all" ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY "local_authenticated_all" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t
    );
  END LOOP;
END $$;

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

-- Storage buckets --------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('exercise-assets', 'exercise-assets', true),
  ('exercise-audios', 'exercise-audios', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "local_storage_read_exercise_assets" ON storage.objects;
DROP POLICY IF EXISTS "local_storage_insert_exercise_assets" ON storage.objects;
DROP POLICY IF EXISTS "local_storage_update_exercise_assets" ON storage.objects;
DROP POLICY IF EXISTS "local_storage_delete_exercise_assets" ON storage.objects;

CREATE POLICY "local_storage_read_exercise_assets"
ON storage.objects FOR SELECT
TO public
USING (bucket_id IN ('exercise-assets', 'exercise-audios'));

CREATE POLICY "local_storage_insert_exercise_assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id IN ('exercise-assets', 'exercise-audios'));

CREATE POLICY "local_storage_update_exercise_assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id IN ('exercise-assets', 'exercise-audios'));

CREATE POLICY "local_storage_delete_exercise_assets"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id IN ('exercise-assets', 'exercise-audios'));
