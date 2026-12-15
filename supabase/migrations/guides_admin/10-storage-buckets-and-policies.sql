-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Storage buckets and policies
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Storage buckets and policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'guide-photos',
    'guide-photos',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'guide-documents',
    'guide-documents',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Guide photos are public" on storage.objects;
create policy "Guide photos are public"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'guide-photos');

drop policy if exists "Guides upload own photos" on storage.objects;
create policy "Guides upload own photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Guides update own photos" on storage.objects;
create policy "Guides update own photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Guides delete own photos" on storage.objects;
create policy "Guides delete own photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins manage guide photos" on storage.objects;
create policy "Admins manage guide photos"
  on storage.objects for all to authenticated
  using (bucket_id = 'guide-photos' and public.is_admin())
  with check (bucket_id = 'guide-photos' and public.is_admin());

drop policy if exists "Guides read own documents" on storage.objects;
create policy "Guides read own documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'guide-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Guides upload own documents" on storage.objects;
create policy "Guides upload own documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'guide-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins read guide documents" on storage.objects;
create policy "Admins read guide documents"
  on storage.objects for select to authenticated
  using (bucket_id = 'guide-documents' and public.is_admin());

drop policy if exists "Admins manage guide documents" on storage.objects;
create policy "Admins manage guide documents"
  on storage.objects for all to authenticated
  using (bucket_id = 'guide-documents' and public.is_admin())
  with check (bucket_id = 'guide-documents' and public.is_admin());

