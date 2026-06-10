-- Phase 2: Brand campaigns (Javis / Nira MVP)
-- Spec: docs/schema.md
-- Tables: campaigns (+ enums campaign_status, reward_type, claim_type)

-- =============================================================================
-- UP
-- =============================================================================

CREATE TYPE public.campaign_status AS ENUM ('draft', 'active', 'completed');

CREATE TYPE public.reward_type AS ENUM ('cash', 'product', 'voucher');

CREATE TYPE public.claim_type AS ENUM ('promo_code', 'external_link');

-- Resolve owning brand for the current auth user (RLS helper)
CREATE OR REPLACE FUNCTION public.auth_user_brand_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.brands WHERE profile_id = auth.uid() LIMIT 1;
$$;

CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.brands (id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL,
  objective text,
  content_type_required text NOT NULL,
  reward_type public.reward_type NOT NULL,
  reward_amount numeric(12, 2),
  reward_description text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  max_creators integer NOT NULL,
  status public.campaign_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  deal_title text,
  deal_description text,
  claim_type public.claim_type,
  promo_code text,
  claim_url text,
  deal_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT campaigns_ends_after_starts CHECK (ends_at > starts_at),
  CONSTRAINT campaigns_max_creators_positive CHECK (max_creators > 0)
);

CREATE INDEX campaigns_brand_id_idx ON public.campaigns (brand_id);
CREATE INDEX campaigns_status_idx ON public.campaigns (status);
CREATE INDEX campaigns_status_ends_at_idx ON public.campaigns (status, ends_at);

COMMENT ON TABLE public.campaigns IS 'Brand-owned creator campaigns; active rows surface deals to members.';

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "campaigns_select_brand_owner"
  ON public.campaigns
  FOR SELECT
  TO authenticated
  USING (brand_id = public.auth_user_brand_id() OR public.is_admin());

CREATE POLICY "campaigns_select_creators_active"
  ON public.campaigns
  FOR SELECT
  TO authenticated
  USING (
    status = 'active'::public.campaign_status
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'creator'::public.user_role
    )
  );

CREATE POLICY "campaigns_select_members_active_deals"
  ON public.campaigns
  FOR SELECT
  TO authenticated
  USING (
    status = 'active'::public.campaign_status
    AND deal_title IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'end_user'::public.user_role
    )
  );

CREATE POLICY "campaigns_insert_brand_owner"
  ON public.campaigns
  FOR INSERT
  TO authenticated
  WITH CHECK (
    brand_id = public.auth_user_brand_id()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'brand'::public.user_role
    )
  );

CREATE POLICY "campaigns_update_brand_owner"
  ON public.campaigns
  FOR UPDATE
  TO authenticated
  USING (brand_id = public.auth_user_brand_id())
  WITH CHECK (brand_id = public.auth_user_brand_id());

CREATE TRIGGER campaigns_set_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT, INSERT, UPDATE ON public.campaigns TO authenticated;

-- =============================================================================
-- DOWN (rollback) — run manually in reverse order
-- =============================================================================
--
-- DROP TRIGGER IF EXISTS campaigns_set_updated_at ON public.campaigns;
-- DROP POLICY IF EXISTS "campaigns_update_brand_owner" ON public.campaigns;
-- DROP POLICY IF EXISTS "campaigns_insert_brand_owner" ON public.campaigns;
-- DROP POLICY IF EXISTS "campaigns_select_members_active_deals" ON public.campaigns;
-- DROP POLICY IF EXISTS "campaigns_select_creators_active" ON public.campaigns;
-- DROP POLICY IF EXISTS "campaigns_select_brand_owner" ON public.campaigns;
-- DROP TABLE IF EXISTS public.campaigns;
-- DROP FUNCTION IF EXISTS public.auth_user_brand_id();
-- DROP TYPE IF EXISTS public.claim_type;
-- DROP TYPE IF EXISTS public.reward_type;
-- DROP TYPE IF EXISTS public.campaign_status;
