
-- NovaStore AI Customer Support
-- Human Handoff: Track customer requests for human support.

ALTER TABLE public.conversations
ADD COLUMN IF NOT EXISTS handoff_status TEXT
DEFAULT 'none';

-- Ensure only valid handoff statuses are allowed.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'conversations_handoff_status_check'
  ) THEN
    ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_handoff_status_check
    CHECK (handoff_status IN ('none', 'pending', 'resolved'));
  END IF;
END $$;
