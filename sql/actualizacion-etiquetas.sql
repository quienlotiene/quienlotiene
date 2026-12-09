-- Ejecutar una sola vez en Supabase → SQL Editor, si ya tenías la base creada.
-- ¿Quién lo tiene? · etiquetas de personas ("esposo/a", "vecino/a"…). Solo las ve quien las pone.
create table public.contact_labels (
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  contact_id uuid not null references public.profiles(id) on delete cascade,
  label      text not null check (char_length(label) between 1 and 30),
  primary key (user_id, contact_id)
);
alter table public.contact_labels enable row level security;
create policy labels_select on public.contact_labels for select to authenticated using (user_id = auth.uid());
create policy labels_insert on public.contact_labels for insert to authenticated with check (user_id = auth.uid() and public.is_friend(contact_id));
create policy labels_delete on public.contact_labels for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.contact_labels to authenticated;
