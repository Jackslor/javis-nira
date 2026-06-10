-- Phase 4: End-user deals, saved deals, and points (Javis / Nira MVP)
-- Spec: docs/schema.md

-- =============================================================================
-- UP
-- =============================================================================

CREATE TYPE public.points_action AS ENUM ('signup', 'save_deal', 'visit_deal');

CREATE TABLE public.saved_deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT saved_deals_unique_profile_campaign UNIQUE (profile_id, campaign_id)
);

CREATE INDEX saved_deals_profile_id_idx ON public.saved_deals (profile_id);

COMMENT ON TABLE public.saved_deals IS 'End-user bookmarks for campaign deals.';

ALTER TABLE public.saved_deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saved_deals_select_own"
  ON public.saved_deals
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

CREATE POLICY "saved_deals_insert_own_active_deal"
  ON public.saved_deals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    profile_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'end_user'::public.user_role
    )
    AND EXISTS (
      SELECT 1 FROM public.campaigns c
      WHERE c.id = campaign_id
        AND c.status = 'active'::public.campaign_status
        AND c.deal_title IS NOT NULL
    )
  );

CREATE POLICY "saved_deals_delete_own"
  ON public.saved_deals
  FOR DELETE
  TO authenticated
  USING (profile_id = auth.uid());

CREATE TRIGGER saved_deals_set_updated_at
  BEFORE UPDATE ON public.saved_deals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.points_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  action public.points_action NOT NULL,
  points integer NOT NULL CHECK (points > 0),
  reference_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX points_ledger_signup_once_idx
  ON public.points_ledger (profile_id, action)
  WHERE action = 'signup'::public.points_action;

CREATE UNIQUE INDEX points_ledger_action_reference_idx
  ON public.points_ledger (profile_id, action, reference_id)
  WHERE reference_id IS NOT NULL;

CREATE INDEX points_ledger_profile_id_idx ON public.points_ledger (profile_id);

COMMENT ON TABLE public.points_ledger IS 'Append-only points audit log for end users.';

ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "points_ledger_select_own"
  ON public.points_ledger
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

CREATE OR REPLACE FUNCTION public.award_points(
  p_action public.points_action,
  p_reference_id uuid DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_id uuid := auth.uid();
  v_points integer;
  v_inserted boolean := false;
  v_balance integer;
BEGIN
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_profile_id AND role = 'end_user'::public.user_role
  ) THEN
    RAISE EXCEPTION 'not end user';
  END IF;

  v_points := CASE p_action
    WHEN 'signup' THEN 50
    WHEN 'save_deal' THEN 10
    WHEN 'visit_deal' THEN 5
    ELSE 0
  END;

  IF v_points <= 0 THEN
    RAISE EXCEPTION 'invalid action';
  END IF;

  BEGIN
    INSERT INTO public.points_ledger (profile_id, action, points, reference_id)
    VALUES (v_profile_id, p_action, v_points, p_reference_id);
    v_inserted := true;
  EXCEPTION
    WHEN unique_violation THEN
      v_inserted := false;
  END;

  IF v_inserted THEN
    UPDATE public.end_user_profiles
    SET points_balance = points_balance + v_points
    WHERE profile_id = v_profile_id
    RETURNING points_balance INTO v_balance;
  ELSE
    SELECT points_balance INTO v_balance
    FROM public.end_user_profiles
    WHERE profile_id = v_profile_id;
  END IF;

  RETURN COALESCE(v_balance, 0);
END;
$$;

COMMENT ON FUNCTION public.award_points IS
  'Awards PRD points idempotently: signup 50, save_deal 10, visit_deal 5.';

GRANT SELECT ON public.saved_deals TO authenticated;
GRANT INSERT, DELETE ON public.saved_deals TO authenticated;
GRANT SELECT ON public.points_ledger TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_points(public.points_action, uuid) TO authenticated;

-- =============================================================================
-- DOWN (rollback) — run manually in reverse order
-- =============================================================================
--
-- REVOKE EXECUTE ON FUNCTION public.award_points(public.points_action, uuid) FROM authenticated;
-- DROP FUNCTION IF EXISTS public.award_points(public.points_action, uuid);
-- DROP POLICY IF EXISTS "points_ledger_select_own" ON public.points_ledger;
-- DROP TABLE IF EXISTS public.points_ledger;
-- DROP TRIGGER IF EXISTS saved_deals_set_updated_at ON public.saved_deals;
-- DROP POLICY IF EXISTS "saved_deals_delete_own" ON public.saved_deals;
-- DROP POLICY IF EXISTS "saved_deals_insert_own_active_deal" ON public.saved_deals;
-- DROP POLICY IF EXISTS "saved_deals_select_own" ON public.saved_deals;
-- DROP TABLE IF EXISTS public.saved_deals;
-- DROP TYPE IF EXISTS public.points_action;
