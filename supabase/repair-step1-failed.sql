-- One-time repair after failed phase1 push (is_admin before profiles).
-- Run in Supabase SQL Editor, then: npx supabase db push

DROP TYPE IF EXISTS public.user_role CASCADE;
