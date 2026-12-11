-- Row-Level Security (RLS) Policies for FlexWrk 2.0

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escrow_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles: public read for marketplace discovery, self write
CREATE POLICY "profiles_public_read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_self_insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Freelancer profiles
CREATE POLICY "freelancer_profiles_public_read" ON public.freelancer_profiles FOR SELECT USING (true);
CREATE POLICY "freelancer_profiles_self_insert" ON public.freelancer_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "freelancer_profiles_self_update" ON public.freelancer_profiles FOR UPDATE USING (auth.uid() = user_id);

-- Client profiles
CREATE POLICY "client_profiles_public_read" ON public.client_profiles FOR SELECT USING (true);
CREATE POLICY "client_profiles_self_insert" ON public.client_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "client_profiles_self_update" ON public.client_profiles FOR UPDATE USING (auth.uid() = user_id);

-- Portfolio items
CREATE POLICY "portfolio_public_read" ON public.portfolio_items FOR SELECT USING (true);
CREATE POLICY "portfolio_owner_manage" ON public.portfolio_items
  FOR ALL USING (auth.uid() = freelancer_id) WITH CHECK (auth.uid() = freelancer_id);

-- Jobs: open jobs visible publicly; clients manage their own jobs
CREATE POLICY "jobs_public_or_owner_read" ON public.jobs
  FOR SELECT USING (status = 'open' OR client_id = auth.uid());
CREATE POLICY "jobs_client_insert" ON public.jobs
  FOR INSERT WITH CHECK (auth.uid() = client_id);
CREATE POLICY "jobs_client_update" ON public.jobs
  FOR UPDATE USING (auth.uid() = client_id);
CREATE POLICY "jobs_client_delete" ON public.jobs
  FOR DELETE USING (auth.uid() = client_id);

-- Saved jobs
CREATE POLICY "saved_jobs_owner" ON public.saved_jobs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Proposals: visible to freelancer or job owner client
CREATE POLICY "proposals_participant_read" ON public.proposals
  FOR SELECT USING (
    freelancer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.client_id = auth.uid())
  );
CREATE POLICY "proposals_freelancer_insert" ON public.proposals
  FOR INSERT WITH CHECK (freelancer_id = auth.uid());
CREATE POLICY "proposals_participant_update" ON public.proposals
  FOR UPDATE USING (
    freelancer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.client_id = auth.uid())
  );

-- Contracts: only participants can read (mutations enforced by backend service role)
CREATE POLICY "contracts_participant_read" ON public.contracts
  FOR SELECT USING (client_id = auth.uid() OR freelancer_id = auth.uid());

-- Milestones: only contract participants can read
CREATE POLICY "milestones_participant_read" ON public.milestones
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_id AND (c.client_id = auth.uid() OR c.freelancer_id = auth.uid())
    )
  );

-- Deliverables: only contract participants can read
CREATE POLICY "deliverables_participant_read" ON public.deliverables
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.milestones m
      JOIN public.contracts c ON c.id = m.contract_id
      WHERE m.id = milestone_id AND (c.client_id = auth.uid() OR c.freelancer_id = auth.uid())
    )
  );

-- Conversations & Messages: strict participant access
CREATE POLICY "conversations_participant" ON public.conversations
  FOR ALL USING (client_id = auth.uid() OR freelancer_id = auth.uid())
  WITH CHECK (client_id = auth.uid() OR freelancer_id = auth.uid());

CREATE POLICY "messages_participant_read" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations cv
      WHERE cv.id = conversation_id AND (cv.client_id = auth.uid() OR cv.freelancer_id = auth.uid())
    )
  );
CREATE POLICY "messages_participant_insert" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversations cv
      WHERE cv.id = conversation_id AND (cv.client_id = auth.uid() OR cv.freelancer_id = auth.uid())
    )
  );
CREATE POLICY "messages_participant_update" ON public.messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.conversations cv
      WHERE cv.id = conversation_id AND (cv.client_id = auth.uid() OR cv.freelancer_id = auth.uid())
    )
  );

-- Escrow transactions: contract participants read-only
CREATE POLICY "escrow_participant_read" ON public.escrow_transactions
  FOR SELECT USING (payer_id = auth.uid() OR payee_id = auth.uid());

-- Reviews: public read for marketplace trust
CREATE POLICY "reviews_public_read" ON public.reviews FOR SELECT USING (true);

-- Notifications: owner read & mark-read
CREATE POLICY "notifications_owner_read" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notifications_owner_update" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid());
