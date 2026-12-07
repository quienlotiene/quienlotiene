-- ============================================================================
-- ¿Quién lo tiene? · esquema completo (ejecutar una sola vez en un proyecto NUEVO)
-- Supabase → SQL Editor → pegar todo → Run
-- ============================================================================

-- ---------- Perfiles ---------------------------------------------------------
create table public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  username          text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name      text not null check (char_length(display_name) between 1 and 40),
  findable_by_email boolean not null default true,
  created_at        timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_username text := lower(coalesce(new.raw_user_meta_data->>'username', ''));
  v_name     text := coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), v_username);
begin
  insert into public.profiles (id, username, display_name)
  values (new.id, v_username, left(v_name, 40));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Amistades --------------------------------------------------------
create table public.friendships (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at   timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index friendships_pair_uq
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id);

-- ---------- Objetos ----------------------------------------------------------
create table public.items (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  category   text not null default 'otros'
             check (category in ('cocina','herramientas','ropa','libros','deportes','electronica','otros')),
  photo_path text,
  home_place text check (char_length(home_place) <= 80),
  note       text check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index items_owner_idx on public.items (owner_id);
create index items_photo_idx on public.items (photo_path) where photo_path is not null;

-- Objetos compartidos: además del dueño, estas personas los ven y pueden prestarlos o marcarlos devueltos
create table public.item_shares (
  item_id uuid not null references public.items(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (item_id, user_id)
);
create index item_shares_user_idx on public.item_shares (user_id);

-- ---------- Préstamos --------------------------------------------------------
create table public.loans (
  id                        uuid primary key default gen_random_uuid(),
  item_id                   uuid not null references public.items(id) on delete cascade,
  lent_by                   uuid default auth.uid() references public.profiles(id) on delete set null,
  borrower_user_id          uuid references public.profiles(id) on delete set null,
  borrower_name             text not null check (char_length(borrower_name) between 1 and 60),
  borrower_phone            text check (char_length(borrower_phone) <= 30),
  lent_at                   date not null default current_date,
  due_at                    date,
  place_note                text check (char_length(place_note) <= 200),
  place_photo_path          text,
  borrower_says_returned_at timestamptz,
  returned_at               timestamptz,
  returned_by               uuid references public.profiles(id) on delete set null,
  return_note               text check (char_length(return_note) <= 200),
  created_at                timestamptz not null default now(),
  check (due_at is null or due_at >= lent_at)
);
-- Un objeto solo puede tener un préstamo abierto a la vez
create unique index loans_one_open_per_item on public.loans (item_id) where returned_at is null;
create index loans_item_idx     on public.loans (item_id);
create index loans_borrower_idx on public.loans (borrower_user_id) where returned_at is null;
create index loans_photo_idx    on public.loans (place_photo_path) where place_photo_path is not null;

create function public.set_returned_by() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.returned_at is not null and old.returned_at is null then
    new.returned_by := auth.uid();
  end if;
  return new;
end $$;
create trigger loans_set_returned_by before update on public.loans
  for each row execute function public.set_returned_by();

-- ---------- Funciones auxiliares (evitan recursión en las políticas) ---------
create function public.is_item_owner(p_item uuid) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.items where id = p_item and owner_id = auth.uid())
$$;

create function public.is_item_member(p_item uuid) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.items where id = p_item and owner_id = auth.uid())
      or exists (select 1 from public.item_shares where item_id = p_item and user_id = auth.uid())
$$;

create function public.is_item_borrower(p_item uuid) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.loans
                 where item_id = p_item and borrower_user_id = auth.uid() and returned_at is null)
$$;

create function public.is_friend(p_other uuid) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.friendships
                 where status = 'accepted'
                   and ((requester_id = auth.uid() and addressee_id = p_other)
                     or (addressee_id = auth.uid() and requester_id = p_other)))
$$;

-- ---------- Funciones públicas (RPC) ----------------------------------------
-- ¿Está libre ese nombre de usuario? (se usa antes de registrarse)
create function public.username_available(p_username text) returns boolean
language sql security definer stable set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(p_username))
$$;

-- Buscar persona: usuario exacto o correo exacto (solo si esa persona permite ser encontrada por correo)
create function public.find_user(p_query text)
returns table (id uuid, username text, display_name text)
language plpgsql security definer stable set search_path = '' as $$
declare
  q text := lower(trim(p_query));
begin
  if auth.uid() is null then return; end if;
  if position('@' in q) > 0 and position('.' in q) > 0 then
    return query
      select p.id, p.username, p.display_name
      from public.profiles p join auth.users u on u.id = p.id
      where lower(u.email) = q and p.findable_by_email and p.id <> auth.uid();
  else
    return query
      select p.id, p.username, p.display_name
      from public.profiles p
      where p.username = ltrim(q, '@') and p.id <> auth.uid();
  end if;
end $$;

-- Quien recibió el objeto avisa "ya lo devolví" (el dueño lo confirma después)
create function public.say_returned(p_loan uuid) returns void
language sql security definer set search_path = '' as $$
  update public.loans set borrower_says_returned_at = now()
  where id = p_loan and borrower_user_id = auth.uid() and returned_at is null
$$;

-- Borrar la propia cuenta y todo lo que contiene
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- Permisos de funciones -------------------------------------------
revoke execute on all functions in schema public from public, anon;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.find_user(text),
                           public.say_returned(uuid),
                           public.delete_my_account(),
                           public.is_item_owner(uuid),
                           public.is_item_member(uuid),
                           public.is_item_borrower(uuid),
                           public.is_friend(uuid) to authenticated;

-- ---------- Seguridad por fila (RLS) ----------------------------------------
alter table public.profiles    enable row level security;
alter table public.friendships enable row level security;
alter table public.items       enable row level security;
alter table public.item_shares enable row level security;
alter table public.loans       enable row level security;

-- profiles: yo y las personas con las que tengo (o pedí) amistad
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from public.friendships f
    where (f.requester_id = auth.uid() and f.addressee_id = profiles.id)
       or (f.addressee_id = auth.uid() and f.requester_id = profiles.id))
);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant  update (display_name, findable_by_email) on public.profiles to authenticated;

-- friendships
create policy friendships_select on public.friendships for select to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());
create policy friendships_insert on public.friendships for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');
create policy friendships_update on public.friendships for update to authenticated
  using (addressee_id = auth.uid()) with check (addressee_id = auth.uid());
create policy friendships_delete on public.friendships for delete to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());
revoke update on public.friendships from authenticated;
grant  update (status) on public.friendships to authenticated;

-- items
create policy items_select on public.items for select to authenticated
  using (owner_id = auth.uid() or public.is_item_member(id) or public.is_item_borrower(id));
create policy items_insert on public.items for insert to authenticated
  with check (owner_id = auth.uid());
create policy items_update on public.items for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy items_delete on public.items for delete to authenticated
  using (owner_id = auth.uid());
revoke update on public.items from authenticated;
grant  update (name, category, photo_path, home_place, note) on public.items to authenticated;

-- item_shares
create policy shares_select on public.item_shares for select to authenticated
  using (user_id = auth.uid() or public.is_item_owner(item_id));
create policy shares_insert on public.item_shares for insert to authenticated
  with check (public.is_item_owner(item_id) and public.is_friend(user_id));
create policy shares_delete on public.item_shares for delete to authenticated
  using (public.is_item_owner(item_id) or user_id = auth.uid());

-- loans
create policy loans_select on public.loans for select to authenticated
  using (public.is_item_member(item_id) or borrower_user_id = auth.uid());
create policy loans_insert on public.loans for insert to authenticated
  with check (public.is_item_member(item_id)
              and lent_by = auth.uid()
              and returned_at is null
              and (borrower_user_id is null or public.is_friend(borrower_user_id)));
create policy loans_update on public.loans for update to authenticated
  using (public.is_item_member(item_id)) with check (public.is_item_member(item_id));
create policy loans_delete on public.loans for delete to authenticated
  using (public.is_item_owner(item_id));
revoke update on public.loans from authenticated;
grant  update (returned_at, return_note, due_at) on public.loans to authenticated;

-- ---------- Fotos (Storage privado) -----------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy fotos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy fotos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy fotos_select on storage.objects for select to authenticated using (
  bucket_id = 'fotos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.items i where i.photo_path = storage.objects.name)
    or exists (select 1 from public.loans l where l.place_photo_path = storage.objects.name)
  )
);


create table public.requests (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  text         text not null check (char_length(text) between 1 and 120),
  needed_by    date,
  status       text not null default 'open' check (status in ('open', 'closed')),
  created_at   timestamptz not null default now()
);
create index requests_requester_idx on public.requests (requester_id, created_at desc);

-- A quién se le pidió y qué respondió. Más adelante, un "muro" puede reutilizar esta misma tabla:
-- cada persona que toque "yo tengo" agrega su fila.
create table public.request_targets (
  request_id  uuid not null references public.requests(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  answer      text check (answer in ('yes', 'no')),
  note        text check (char_length(note) <= 200),
  answered_at timestamptz,
  primary key (request_id, user_id)
);
create index request_targets_user_idx on public.request_targets (user_id);

create function public.is_request_owner(p_request uuid) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.requests where id = p_request and requester_id = auth.uid())
$$;

create function public.is_request_target(p_request uuid) returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.request_targets where request_id = p_request and user_id = auth.uid())
$$;

-- Responder un pedido. Es atómico: si dos personas dicen "sí" a la vez, gana la primera
-- y el pedido se cierra para las demás.
create function public.answer_request(p_request uuid, p_answer text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
begin
  if p_answer not in ('yes', 'no') then raise exception 'invalid answer'; end if;
  select status into v_status from public.requests where id = p_request for update;
  if v_status is distinct from 'open' then raise exception 'request closed'; end if;
  update public.request_targets
     set answer = p_answer,
         note = nullif(left(trim(coalesce(p_note, '')), 200), ''),
         answered_at = now()
   where request_id = p_request and user_id = auth.uid() and answer is null;
  if not found then raise exception 'not allowed'; end if;
  if p_answer = 'yes' then
    update public.requests set status = 'closed' where id = p_request;
  end if;
end $$;

revoke execute on function public.is_request_owner(uuid), public.is_request_target(uuid),
                           public.answer_request(uuid, text, text) from public, anon;
grant  execute on function public.is_request_owner(uuid), public.is_request_target(uuid),
                           public.answer_request(uuid, text, text) to authenticated;

alter table public.requests        enable row level security;
alter table public.request_targets enable row level security;

create policy requests_select on public.requests for select to authenticated
  using (requester_id = auth.uid() or public.is_request_target(id));
create policy requests_insert on public.requests for insert to authenticated
  with check (requester_id = auth.uid() and status = 'open');
create policy requests_update on public.requests for update to authenticated
  using (requester_id = auth.uid()) with check (requester_id = auth.uid());
create policy requests_delete on public.requests for delete to authenticated
  using (requester_id = auth.uid());
revoke update on public.requests from authenticated;
grant  update (status) on public.requests to authenticated;

-- Quien pidió ve todas las respuestas; cada persona pedida ve solo la suya
create policy targets_select on public.request_targets for select to authenticated
  using (user_id = auth.uid() or public.is_request_owner(request_id));
create policy targets_insert on public.request_targets for insert to authenticated
  with check (public.is_request_owner(request_id) and public.is_friend(user_id) and answer is null);
revoke update on public.request_targets from authenticated;
