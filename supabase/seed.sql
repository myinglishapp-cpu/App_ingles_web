-- ==============================================================================
-- Local development seed data
-- Admin login: admin@local.test / admin123
-- Student login: student@local.test / student123
-- ==============================================================================

-- Auth users (admin + student) ------------------------------------------------
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) VALUES
(
  '00000000-0000-0000-0000-000000000000',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'authenticated',
  'authenticated',
  'admin@local.test',
  extensions.crypt('admin123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Local Admin"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
),
(
  '00000000-0000-0000-0000-000000000000',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'authenticated',
  'authenticated',
  'student@local.test',
  extensions.crypt('student123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Test Student"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES
(
  'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","email":"admin@local.test","email_verified":true,"phone_verified":false}',
  'email',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  now(),
  now(),
  now()
),
(
  'bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","email":"student@local.test","email_verified":true,"phone_verified":false}',
  'email',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  now(),
  now(),
  now()
)
ON CONFLICT (id) DO NOTHING;

-- Profiles ---------------------------------------------------------------------
INSERT INTO public.profiles (
  id, email, full_name, name, last_name, role, total_exp, current_hearts, max_hearts
) VALUES
(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'admin@local.test',
  'Local Admin',
  'Local',
  'Admin',
  'admin',
  0,
  5,
  5
),
(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'student@local.test',
  'Test Student',
  'Test',
  'Student',
  'student',
  120,
  5,
  5
)
ON CONFLICT (id) DO NOTHING;

-- Grade / course / unit / classes ---------------------------------------------
INSERT INTO public.grade (id, name, abbreviation)
VALUES ('11111111-1111-4111-8111-111111111111', 'Primary', 'PRI')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.course (id, id_grade, name, description)
VALUES (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  'English Local Test Course',
  'Seeded course for testing lesson media reuse.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.unit (id, id_course, name, order_index, difficulty)
VALUES (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  'Unit 1: Basics',
  1,
  'low'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.class (id, id_unit, name, order_index, type)
VALUES
(
  '44444444-4444-4444-8444-444444444444',
  '33333333-3333-4333-8333-333333333333',
  'Lesson 1: Greetings',
  1,
  'mix'
),
(
  '55555555-5555-4555-8555-555555555555',
  '33333333-3333-4333-8333-333333333333',
  'Lesson 2: Colors',
  2,
  'mix'
)
ON CONFLICT (id) DO NOTHING;

-- Seeded exercises for Lesson 1 -----------------------------------------------
INSERT INTO public.exercise (
  id, id_class, name, description, type, content, order_index, points_reward
) VALUES
(
  '66666666-6666-4666-8666-666666666601',
  '44444444-4444-4444-8444-444444444444',
  'Greetings Vocabulary',
  'Learn the basic greetings',
  'overview_session',
  '{"items":[{"words":[{"word":"hello","translation":"hola"},{"word":"goodbye","translation":"adiós"},{"word":"please","translation":"por favor"},{"word":"thank you","translation":"gracias"}]}]}'::jsonb,
  1,
  10
),
(
  '66666666-6666-4666-8666-666666666602',
  '44444444-4444-4444-8444-444444444444',
  'Greetings Gallery',
  'Look at the images and read their descriptions',
  'image_gallery',
  '{"items":[{"images":[{"url":"http://localhost:3000/600x600.png","description":"Sample image"},{"url":"https://picsum.photos/seed/gallery/600/400","description":"A random scene"}]}]}'::jsonb,
  2,
  10
),
(
  '66666666-6666-4666-8666-666666666603',
  '44444444-4444-4444-8444-444444444444',
  'Match Greetings',
  'Match each image with its greeting',
  'match_names',
  '{"items":[{"images":[{"url":"http://localhost:3000/600x600.png","description":"Hello"},{"url":"https://picsum.photos/seed/match/600/400","description":"Goodbye"}]}]}'::jsonb,
  3,
  10
),
(
  '66666666-6666-4666-8666-666666666604',
  '44444444-4444-4444-8444-444444444444',
  'Say Hello',
  'Say the word that corresponds to the image',
  'say_word',
  '{"items":[{"image_url":"http://localhost:3000/600x600.png","image_title":"Hello"}]}'::jsonb,
  4,
  10
),
(
  '66666666-6666-4666-8666-666666666605',
  '44444444-4444-4444-8444-444444444444',
  'Write Hello',
  'Write the word that corresponds to the image',
  'write_word',
  '{"mode":"free_input","items":[{"image_url":"http://localhost:3000/600x600.png","image_title":"Hello"}]}'::jsonb,
  5,
  10
),
(
  '66666666-6666-4666-8666-666666666606',
  '44444444-4444-4444-8444-444444444444',
  'Identify Greeting',
  'Listen and choose the correct picture',
  'identify_picture',
  '{"items":[{"audio_url":"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3","images":[{"image_url":"http://localhost:3000/600x600.png","is_correct":true},{"image_url":"https://picsum.photos/seed/identify/600/400","is_correct":false}]}]}'::jsonb,
  6,
  10
)
ON CONFLICT (id) DO NOTHING;

-- Sample lesson media (Lesson 1) ----------------------------------------------
INSERT INTO public.lesson_media (
  id, id_class, name, url, type, mime_type, size, storage_path
) VALUES
(
  '77777777-7777-4777-8777-777777777701',
  '44444444-4444-4444-8444-444444444444',
  'sample-600x600.png',
  'http://localhost:3000/600x600.png',
  'image',
  'image/png',
  8935,
  NULL
),
(
  '77777777-7777-4777-8777-777777777702',
  '44444444-4444-4444-8444-444444444444',
  'picsum-sample',
  'https://picsum.photos/seed/lesson-media/600/400',
  'image',
  'image/jpeg',
  NULL,
  NULL
),
(
  '77777777-7777-4777-8777-777777777703',
  '44444444-4444-4444-8444-444444444444',
  'sample-audio.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'audio',
  'audio/mpeg',
  NULL,
  NULL
),
(
  '77777777-7777-4777-8777-777777777704',
  '44444444-4444-4444-8444-444444444444',
  'sample-video.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'video',
  'video/mp4',
  NULL,
  NULL
)
ON CONFLICT (id) DO NOTHING;

-- Student progress seed (for dashboard) ---------------------------------------
INSERT INTO public.streak_student (id_student_profile, current_streak, longest_streak, last_activity_date)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 2, 5, CURRENT_DATE)
ON CONFLICT (id_student_profile) DO NOTHING;

INSERT INTO public.daily_activity (id_student_profile, xp_earned, activity_date)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 40, CURRENT_DATE)
ON CONFLICT DO NOTHING;
