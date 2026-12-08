-- Ejecutar una sola vez en Supabase → SQL Editor, si ya tenías la base creada.
-- ¿Quién lo tiene? · foto de perfil
alter table public.profiles add column avatar_path text;
alter table public.profiles add constraint profiles_avatar_own check (avatar_path is null or avatar_path like id::text || '/%');
grant update (avatar_path) on public.profiles to authenticated;

drop policy fotos_select on storage.objects;
create policy fotos_select on storage.objects for select to authenticated using (
  bucket_id = 'fotos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.items i where i.photo_path = storage.objects.name)
    or exists (select 1 from public.loans l where l.place_photo_path = storage.objects.name)
    or exists (select 1 from public.profiles p where p.avatar_path = storage.objects.name)
  )
);
