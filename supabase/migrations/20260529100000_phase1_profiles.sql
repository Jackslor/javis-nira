-- Phase 1: Auth & profiles (Javis / Nira MVP)
-- Spec: docs/schema.md
-- Tables: profiles, brands, creators, end_user_profiles
-- Includes: user_role enum, RLS, set_updated_at, handle_new_user, role enforcement

-- =============================================================================
-- UP
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Enum: user_role
-- -----------------------------------------------------------------------------
CREATE TYPE public.user_role AS ENUM (
  'brand',
  'creator',
  'end_user',
  'admin'
);

-- -----------------------------------------------------------------------------
-- Helper: touch updated_at on row change
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- Table: profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  role public.user_role NOT NULL,
  full_name text,
  email text NOT NULL,
  avatar_url text,
  onboarding_completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_email_unique UNIQUE (email)
);

CREATE INDEX profiles_role_idx ON public.profiles (role);

COMMENT ON TABLE public.profiles IS 'Core user identity; id matches auth.users.id.';
COMMENT ON COLUMN public.profiles.role IS 'Set at sign-up; immutable except for admin.';

-- -----------------------------------------------------------------------------
-- Helper: admin check (for RLS) — must run after profiles table exists
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'::public.user_role
  );
$$;

COMMENT ON FUNCTION public.is_admin() IS 'Returns true when the current user has admin role.';

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_profile_role_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Profile role cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_prevent_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_change();

-- -----------------------------------------------------------------------------
-- Table: brands (role = brand)
-- -----------------------------------------------------------------------------
CREATE TABLE public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles (id) ON DELETE CASCADE,
  company_name text NOT NULL,
  industry text,
  website text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.brands IS 'Brand company profile; 1:1 with profiles where role is brand.';

ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;

CREATE POLICY "brands_select_own_or_admin"
  ON public.brands
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

CREATE POLICY "brands_insert_own_brand_role"
  ON public.brands
  FOR INSERT
  TO authenticated
  WITH CHECK (
    profile_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'brand'::public.user_role
    )
  );

CREATE POLICY "brands_update_own"
  ON public.brands
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE TRIGGER brands_set_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Table: creators (role = creator)
-- -----------------------------------------------------------------------------
CREATE TABLE public.creators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles (id) ON DELETE CASCADE,
  bio text,
  content_category text NOT NULL,
  social_handles jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.creators IS 'Creator profile; 1:1 with profiles where role is creator.';

ALTER TABLE public.creators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "creators_select_own_or_admin"
  ON public.creators
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

CREATE POLICY "creators_insert_own_creator_role"
  ON public.creators
  FOR INSERT
  TO authenticated
  WITH CHECK (
    profile_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'creator'::public.user_role
    )
  );

CREATE POLICY "creators_update_own"
  ON public.creators
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE TRIGGER creators_set_updated_at
  BEFORE UPDATE ON public.creators
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Table: end_user_profiles (role = end_user)
-- -----------------------------------------------------------------------------
CREATE TABLE public.end_user_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles (id) ON DELETE CASCADE,
  location text,
  points_balance integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT end_user_profiles_points_balance_non_negative CHECK (points_balance >= 0)
);

COMMENT ON TABLE public.end_user_profiles IS 'End-user profile and membership points balance.';
COMMENT ON COLUMN public.end_user_profiles.points_balance IS 'Updated via points_ledger in Phase 4; not client-writable.';

ALTER TABLE public.end_user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "end_user_profiles_select_own_or_admin"
  ON public.end_user_profiles
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

CREATE POLICY "end_user_profiles_insert_own_end_user_role"
  ON public.end_user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    profile_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'end_user'::public.user_role
    )
  );

CREATE POLICY "end_user_profiles_update_own"
  ON public.end_user_profiles
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE TRIGGER end_user_profiles_set_updated_at
  BEFORE UPDATE ON public.end_user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_end_user_points_client_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.points_balance IS DISTINCT FROM NEW.points_balance
     AND auth.uid() IS NOT NULL
     AND NOT public.is_admin() THEN
    NEW.points_balance := OLD.points_balance;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER end_user_profiles_protect_points_balance
  BEFORE UPDATE ON public.end_user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_end_user_points_client_update();

-- -----------------------------------------------------------------------------
-- Role enforcement on extension tables (INSERT)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_brand_profile_role()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = NEW.profile_id
      AND role = 'brand'::public.user_role
  ) THEN
    RAISE EXCEPTION 'brands.profile_id must reference a profile with role brand';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER brands_enforce_profile_role
  BEFORE INSERT ON public.brands
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_brand_profile_role();

CREATE OR REPLACE FUNCTION public.enforce_creator_profile_role()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = NEW.profile_id
      AND role = 'creator'::public.user_role
  ) THEN
    RAISE EXCEPTION 'creators.profile_id must reference a profile with role creator';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER creators_enforce_profile_role
  BEFORE INSERT ON public.creators
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_creator_profile_role();

CREATE OR REPLACE FUNCTION public.enforce_end_user_profile_role()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = NEW.profile_id
      AND role = 'end_user'::public.user_role
  ) THEN
    RAISE EXCEPTION 'end_user_profiles.profile_id must reference a profile with role end_user';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER end_user_profiles_enforce_profile_role
  BEFORE INSERT ON public.end_user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_end_user_profile_role();

-- -----------------------------------------------------------------------------
-- Auth trigger: create profile on sign-up
-- Expects raw_user_meta_data.role = brand | creator | end_user
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  role_text text;
  assigned_role public.user_role;
BEGIN
  role_text := NEW.raw_user_meta_data ->> 'role';

  IF role_text IS NULL OR role_text NOT IN ('brand', 'creator', 'end_user') THEN
    RAISE EXCEPTION 'Sign-up requires raw_user_meta_data.role of brand, creator, or end_user';
  END IF;

  assigned_role := role_text::public.user_role;

  INSERT INTO public.profiles (id, role, email, full_name)
  VALUES (
    NEW.id,
    assigned_role,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1))
  );

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.handle_new_user() IS 'Creates public.profiles row when auth.users row is inserted.';

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Grants for API access
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.brands TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.creators TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.end_user_profiles TO authenticated;

-- =============================================================================
-- DOWN (rollback) — run manually in reverse order if reverting Phase 1
-- =============================================================================
--
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- DROP FUNCTION IF EXISTS public.handle_new_user();
--
-- DROP TRIGGER IF EXISTS end_user_profiles_enforce_profile_role ON public.end_user_profiles;
-- DROP TRIGGER IF EXISTS creators_enforce_profile_role ON public.creators;
-- DROP TRIGGER IF EXISTS brands_enforce_profile_role ON public.brands;
-- DROP FUNCTION IF EXISTS public.enforce_end_user_profile_role();
-- DROP FUNCTION IF EXISTS public.enforce_creator_profile_role();
-- DROP FUNCTION IF EXISTS public.enforce_brand_profile_role();
--
-- DROP TRIGGER IF EXISTS end_user_profiles_protect_points_balance ON public.end_user_profiles;
-- DROP FUNCTION IF EXISTS public.prevent_end_user_points_client_update();
-- DROP TRIGGER IF EXISTS end_user_profiles_set_updated_at ON public.end_user_profiles;
-- DROP TRIGGER IF EXISTS creators_set_updated_at ON public.creators;
-- DROP TRIGGER IF EXISTS brands_set_updated_at ON public.brands;
-- DROP TRIGGER IF EXISTS profiles_prevent_role_change ON public.profiles;
-- DROP FUNCTION IF EXISTS public.prevent_profile_role_change();
-- DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
-- DROP FUNCTION IF EXISTS public.set_updated_at();
--
-- DROP POLICY IF EXISTS "end_user_profiles_update_own" ON public.end_user_profiles;
-- DROP POLICY IF EXISTS "end_user_profiles_insert_own_end_user_role" ON public.end_user_profiles;
-- DROP POLICY IF EXISTS "end_user_profiles_select_own_or_admin" ON public.end_user_profiles;
-- DROP TABLE IF EXISTS public.end_user_profiles;
--
-- DROP POLICY IF EXISTS "creators_update_own" ON public.creators;
-- DROP POLICY IF EXISTS "creators_insert_own_creator_role" ON public.creators;
-- DROP POLICY IF EXISTS "creators_select_own_or_admin" ON public.creators;
-- DROP TABLE IF EXISTS public.creators;
--
-- DROP POLICY IF EXISTS "brands_update_own" ON public.brands;
-- DROP POLICY IF EXISTS "brands_insert_own_brand_role" ON public.brands;
-- DROP POLICY IF EXISTS "brands_select_own_or_admin" ON public.brands;
-- DROP TABLE IF EXISTS public.brands;
--
-- DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
-- DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
-- DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
-- DROP TABLE IF EXISTS public.profiles;
--
-- DROP FUNCTION IF EXISTS public.is_admin();
-- DROP TYPE IF EXISTS public.user_role;
