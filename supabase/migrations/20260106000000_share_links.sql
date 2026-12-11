-- Enlaces públicos temporales: solo se guarda el hash SHA-256 del token

create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  max_views integer check (max_views is null or max_views between 1 and 1000),
  view_count integer not null default 0,
  allow_download boolean not null default false,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_accessed_at timestamptz,
  -- Expiración obligatoria y máximo 30 días desde la creación
  constraint share_link_expiry check (
    expires_at > created_at and expires_at <= created_at + interval '30 days 1 minute'
  )
);
create index share_links_document_idx on public.share_links (document_id);

alter table public.share_links enable row level security;

-- Privilegios: nadie lee token_hash desde la API; solo se puede revocar (revoked_at)
revoke all on public.share_links from anon, authenticated;
grant select (id, document_id, expires_at, revoked_at, max_views, view_count, allow_download, created_by, created_at, last_accessed_at)
  on public.share_links to authenticated;
grant insert on public.share_links to authenticated;
grant update (revoked_at) on public.share_links to authenticated;
grant delete on public.share_links to authenticated;

create policy "share_links_select" on public.share_links
  for select to authenticated
  using (public.has_permission(document_id, 'share'));
create policy "share_links_insert" on public.share_links
  for insert to authenticated
  with check (created_by = (select auth.uid()) and public.has_permission(document_id, 'share'));
create policy "share_links_update" on public.share_links
  for update to authenticated
  using (public.has_permission(document_id, 'share'))
  with check (public.has_permission(document_id, 'share'));
create policy "share_links_delete" on public.share_links
  for delete to authenticated
  using (public.has_permission(document_id, 'share'));

-- Valida y consume un acceso de forma atómica. Sin filas = enlace no disponible.
create or replace function public.consume_share_link(p_hash text)
returns table (
  link_id uuid,
  document_id uuid,
  title text,
  storage_path text,
  mime_type text,
  allow_download boolean
)
language sql
security definer
set search_path = ''
as $$
  with hit as (
    update public.share_links l
    set view_count = l.view_count + 1, last_accessed_at = now()
    where l.token_hash = p_hash
      and l.revoked_at is null
      and l.expires_at > now()
      and (l.max_views is null or l.view_count < l.max_views)
    returning l.id, l.document_id, l.allow_download
  )
  select hit.id, d.id, d.title, d.storage_path, d.mime_type, hit.allow_download
  from hit
  join public.documents d on d.id = hit.document_id
  where d.storage_path is not null;
$$;

-- Igual que consume_share_link pero sin contar el acceso (para la descarga posterior a la vista)
create or replace function public.peek_share_link(p_hash text)
returns table (
  link_id uuid,
  document_id uuid,
  title text,
  storage_path text,
  mime_type text,
  allow_download boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, d.id, d.title, d.storage_path, d.mime_type, l.allow_download
  from public.share_links l
  join public.documents d on d.id = l.document_id
  where l.token_hash = p_hash
    and l.revoked_at is null
    and l.expires_at > now()
    and d.storage_path is not null;
$$;

-- Limitador de intentos fallidos por origen (ventana fija)
create table public.rate_limit_failures (
  key text primary key,
  window_start timestamptz not null default now(),
  failures integer not null default 0
);
alter table public.rate_limit_failures enable row level security;
revoke all on public.rate_limit_failures from anon, authenticated;

create or replace function public.is_rate_limited(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select r.failures >= p_limit
       and r.window_start > now() - make_interval(secs => p_window_seconds)
     from public.rate_limit_failures r where r.key = p_key),
    false
  );
$$;

create or replace function public.record_rate_limit_failure(p_key text, p_window_seconds integer)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.rate_limit_failures as r (key, window_start, failures)
  values (p_key, now(), 1)
  on conflict (key) do update
    set failures = case
          when r.window_start > now() - make_interval(secs => p_window_seconds) then r.failures + 1
          else 1
        end,
        window_start = case
          when r.window_start > now() - make_interval(secs => p_window_seconds) then r.window_start
          else now()
        end;
$$;

-- Solo el servidor (service role) ejecuta estas funciones
revoke execute on function public.consume_share_link(text) from public, anon, authenticated;
revoke execute on function public.peek_share_link(text) from public, anon, authenticated;
revoke execute on function public.is_rate_limited(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.record_rate_limit_failure(text, integer) from public, anon, authenticated;
grant execute on function public.consume_share_link(text) to service_role;
grant execute on function public.peek_share_link(text) to service_role;
grant execute on function public.is_rate_limited(text, integer, integer) to service_role;
grant execute on function public.record_rate_limit_failure(text, integer) to service_role;
