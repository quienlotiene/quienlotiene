-- ============================================================================
-- Pedidos ("¿alguien me presta una escalera?")
-- Si ya ejecutaste lotenesvos.sql ANTES de esta versión, ejecutá solo este archivo.
-- Si todavía no ejecutaste nada, usá lotenesvos.sql, que ya lo incluye.
-- ============================================================================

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
