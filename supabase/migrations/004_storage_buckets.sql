-- Storage Buckets & Policies for Avatars, Portfolios, Deliverables & Chat Attachments

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('portfolios', 'portfolios', true, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf']),
  ('deliverables', 'deliverables', false, 26214400, NULL),
  ('chat-attachments', 'chat-attachments', false, 10485760, NULL)
ON CONFLICT (id) DO NOTHING;

-- Public read for avatars & portfolios
CREATE POLICY "Public read avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Authenticated upload own avatar" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Authenticated update own avatar" ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Public read portfolios" ON storage.objects
  FOR SELECT USING (bucket_id = 'portfolios');
CREATE POLICY "Authenticated upload own portfolio" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'portfolios' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Authenticated delete own portfolio" ON storage.objects
  FOR DELETE USING (bucket_id = 'portfolios' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Authenticated upload & read for deliverables and chat-attachments
CREATE POLICY "Authenticated read deliverables" ON storage.objects
  FOR SELECT USING (bucket_id IN ('deliverables', 'chat-attachments') AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated upload deliverables" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id IN ('deliverables', 'chat-attachments') AND auth.role() = 'authenticated');
