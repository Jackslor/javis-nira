-- Phase 5: In-app notifications (Javis / Nira MVP)
-- Spec: docs/schema.md (notifications)

-- =============================================================================
-- UP
-- =============================================================================

CREATE TYPE public.notification_type AS ENUM (
  'application_received',
  'application_accepted',
  'application_rejected',
  'deal_expiring'
);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  type public.notification_type NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  reference_type text,
  reference_id uuid,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX notifications_profile_id_idx ON public.notifications (profile_id);
CREATE INDEX notifications_profile_unread_idx
  ON public.notifications (profile_id, read_at)
  WHERE read_at IS NULL;

CREATE UNIQUE INDEX notifications_deal_expiring_unique_idx
  ON public.notifications (profile_id, reference_id)
  WHERE type = 'deal_expiring'::public.notification_type;

COMMENT ON TABLE public.notifications IS 'In-app notifications per user profile.';

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select_own"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

CREATE POLICY "notifications_update_own"
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE TRIGGER notifications_set_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.create_notification(
  p_recipient_id uuid,
  p_type public.notification_type,
  p_title text,
  p_body text,
  p_reference_type text DEFAULT NULL,
  p_reference_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_recipient_id IS NULL OR p_title IS NULL OR p_body IS NULL THEN
    RAISE EXCEPTION 'invalid notification payload';
  END IF;

  BEGIN
    INSERT INTO public.notifications (
      profile_id,
      type,
      title,
      body,
      reference_type,
      reference_id
    )
    VALUES (
      p_recipient_id,
      p_type,
      p_title,
      p_body,
      p_reference_type,
      p_reference_id
    )
    RETURNING id INTO v_id;
  EXCEPTION
    WHEN unique_violation THEN
      SELECT id INTO v_id
      FROM public.notifications
      WHERE profile_id = p_recipient_id
        AND type = p_type
        AND reference_id IS NOT DISTINCT FROM p_reference_id
      LIMIT 1;
  END;

  RETURN v_id;
END;
$$;

COMMENT ON FUNCTION public.create_notification IS
  'Inserts in-app notification; idempotent for deal_expiring per reference_id.';

GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_notification(
  uuid,
  public.notification_type,
  text,
  text,
  text,
  uuid
) TO authenticated;

-- =============================================================================
-- DOWN (rollback) — run manually in reverse order
-- =============================================================================
--
-- REVOKE EXECUTE ON FUNCTION public.create_notification(uuid, public.notification_type, text, text, text, uuid) FROM authenticated;
-- DROP FUNCTION IF EXISTS public.create_notification(uuid, public.notification_type, text, text, text, uuid);
-- DROP TRIGGER IF EXISTS notifications_set_updated_at ON public.notifications;
-- DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
-- DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
-- DROP TABLE IF EXISTS public.notifications;
-- DROP TYPE IF EXISTS public.notification_type;
