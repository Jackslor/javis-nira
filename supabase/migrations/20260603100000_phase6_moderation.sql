-- Phase 6: Admin moderation flags (Javis / Nira MVP)
-- Spec: docs/schema.md / docs/roadmap.md Phase 6

-- =============================================================================
-- UP
-- =============================================================================

CREATE TYPE public.moderation_target_type AS ENUM ('campaign', 'profile', 'application');

CREATE TYPE public.moderation_status AS ENUM ('open', 'resolved', 'dismissed');

CREATE TABLE public.content_moderation_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flagged_by uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  target_type public.moderation_target_type NOT NULL,
  target_id uuid NOT NULL,
  reason text NOT NULL,
  notes text,
  status public.moderation_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_moderation_flags_reason_length CHECK (char_length(reason) <= 500)
);

CREATE INDEX content_moderation_flags_status_idx
  ON public.content_moderation_flags (status);

CREATE INDEX content_moderation_flags_target_idx
  ON public.content_moderation_flags (target_type, target_id);

COMMENT ON TABLE public.content_moderation_flags IS
  'Manual content moderation flags created by admin users.';

ALTER TABLE public.content_moderation_flags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "moderation_flags_admin_all"
  ON public.content_moderation_flags
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE TRIGGER content_moderation_flags_set_updated_at
  BEFORE UPDATE ON public.content_moderation_flags
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT, INSERT, UPDATE ON public.content_moderation_flags TO authenticated;

-- =============================================================================
-- DOWN (rollback) — run manually in reverse order
-- =============================================================================
--
-- DROP TRIGGER IF EXISTS content_moderation_flags_set_updated_at ON public.content_moderation_flags;
-- DROP POLICY IF EXISTS "moderation_flags_admin_all" ON public.content_moderation_flags;
-- DROP TABLE IF EXISTS public.content_moderation_flags;
-- DROP TYPE IF EXISTS public.moderation_status;
-- DROP TYPE IF EXISTS public.moderation_target_type;
