-- Phase 3: Creator campaign applications (Javis / Nira MVP)
-- Spec: docs/schema.md
-- Tables: campaign_applications (+ enums application_status, reward_status)

-- =============================================================================
-- UP
-- =============================================================================

CREATE TYPE public.application_status AS ENUM ('pending', 'accepted', 'rejected');

CREATE TYPE public.reward_status AS ENUM ('pending', 'approved', 'paid');

CREATE OR REPLACE FUNCTION public.auth_user_creator_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.creators WHERE profile_id = auth.uid() LIMIT 1;
$$;

COMMENT ON FUNCTION public.auth_user_creator_id() IS 'Returns creators.id for the current auth user.';

CREATE TABLE public.campaign_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns (id) ON DELETE CASCADE,
  creator_id uuid NOT NULL REFERENCES public.creators (id) ON DELETE CASCADE,
  status public.application_status NOT NULL DEFAULT 'pending',
  pitch text,
  submission_url text,
  submission_storage_path text,
  submitted_at timestamptz,
  reward_status public.reward_status,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT campaign_applications_unique_creator_campaign UNIQUE (campaign_id, creator_id),
  CONSTRAINT campaign_applications_pitch_length CHECK (
    pitch IS NULL OR char_length(pitch) <= 300
  )
);

CREATE INDEX campaign_applications_campaign_id_idx
  ON public.campaign_applications (campaign_id);

CREATE INDEX campaign_applications_creator_id_idx
  ON public.campaign_applications (creator_id);

CREATE INDEX campaign_applications_status_idx
  ON public.campaign_applications (status);

COMMENT ON TABLE public.campaign_applications IS
  'Creator applications to campaigns; submissions and reward tracking.';

ALTER TABLE public.campaign_applications ENABLE ROW LEVEL SECURITY;

-- Creator reads own applications
CREATE POLICY "applications_select_creator"
  ON public.campaign_applications
  FOR SELECT
  TO authenticated
  USING (
    creator_id = public.auth_user_creator_id()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_id
        AND c.brand_id = public.auth_user_brand_id()
    )
  );

-- Creator inserts own application for active campaigns
CREATE POLICY "applications_insert_creator"
  ON public.campaign_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    creator_id = public.auth_user_creator_id()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'creator'::public.user_role
    )
    AND EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_id
        AND c.status = 'active'::public.campaign_status
    )
  );

-- Creator updates pitch while pending; submission when accepted
CREATE POLICY "applications_update_creator"
  ON public.campaign_applications
  FOR UPDATE
  TO authenticated
  USING (creator_id = public.auth_user_creator_id())
  WITH CHECK (creator_id = public.auth_user_creator_id());

-- Brand owner reviews applications on their campaigns
CREATE POLICY "applications_update_brand"
  ON public.campaign_applications
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_id
        AND c.brand_id = public.auth_user_brand_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_id
        AND c.brand_id = public.auth_user_brand_id()
    )
  );

CREATE TRIGGER campaign_applications_set_updated_at
  BEFORE UPDATE ON public.campaign_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT, INSERT, UPDATE ON public.campaign_applications TO authenticated;

-- Private bucket for deliverable uploads (URL submission also supported in app)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('submissions', 'submissions', false, 10485760)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- DOWN (rollback) — run manually in reverse order
-- =============================================================================
--
-- DELETE FROM storage.buckets WHERE id = 'submissions';
-- DROP TRIGGER IF EXISTS campaign_applications_set_updated_at ON public.campaign_applications;
-- DROP POLICY IF EXISTS "applications_update_brand" ON public.campaign_applications;
-- DROP POLICY IF EXISTS "applications_update_creator" ON public.campaign_applications;
-- DROP POLICY IF EXISTS "applications_insert_creator" ON public.campaign_applications;
-- DROP POLICY IF EXISTS "applications_select_creator" ON public.campaign_applications;
-- DROP TABLE IF EXISTS public.campaign_applications;
-- DROP FUNCTION IF EXISTS public.auth_user_creator_id();
-- DROP TYPE IF EXISTS public.reward_status;
-- DROP TYPE IF EXISTS public.application_status;
