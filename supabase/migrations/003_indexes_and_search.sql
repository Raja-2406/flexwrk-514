-- Performance Indexes, Full-Text Search & Realtime Publication

CREATE INDEX IF NOT EXISTS idx_jobs_search_vector ON public.jobs USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_jobs_skills ON public.jobs USING GIN (skills_required);
CREATE INDEX IF NOT EXISTS idx_jobs_status_cat_created ON public.jobs (status, category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_freelancer_skills ON public.freelancer_profiles USING GIN (skills);
CREATE INDEX IF NOT EXISTS idx_proposals_job_id ON public.proposals (job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_proposals_freelancer_id ON public.proposals (freelancer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contracts_client_id ON public.contracts (client_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_contracts_freelancer_id ON public.contracts (freelancer_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_milestones_contract_id ON public.milestones (contract_id, order_index);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON public.messages (conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);

-- Enable Supabase Realtime on live collaboration tables
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.milestones;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.proposals;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
