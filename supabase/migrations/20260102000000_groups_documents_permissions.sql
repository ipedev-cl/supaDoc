-- Grupos, documentos, comparticiones y permisos efectivos (con RLS)

-- ============ Tipos ============
create type public.doc_type as enum (
  'certificado_medico',
  'licencia_medica',
  'receta',
  'certificado_educacional',
  'licencia_conducir',
  'permiso_circulacion',
  'otro'
);

-- El orden de declaración define la jerarquía: view < download < edit < share < admin
create type public.doc_permission as enum ('view', 'download', 'edit', 'share', 'admin');

create type public.group_role as enum ('admin', 'member');

-- ============ Tablas ============
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.group_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  doc_type public.doc_type not null default 'otro',
  description text,
  issued_at date,
  expires_at date,
  tags text[] not null default '{}',
  reminder_days integer check (reminder_days is null or reminder_days between 0 and 365),
  storage_path text,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes between 0 and 52428800),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index documents_owner_idx on public.documents (owner_id);
create index documents_expires_idx on public.documents (expires_at) where expires_at is not null;

create table public.document_shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  grantee_user_id uuid references public.profiles (id) on delete cascade,
  grantee_group_id uuid references public.groups (id) on delete cascade,
  permission public.doc_permission not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint share_single_grantee check (num_nonnulls(grantee_user_id, grantee_group_id) = 1)
);
create unique index document_shares_user_uidx
  on public.document_shares (document_id, grantee_user_id) where grantee_user_id is not null;
create unique index document_shares_group_uidx
  on public.document_shares (document_id, grantee_group_id) where grantee_group_id is not null;

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- ============ Funciones auxiliares (SECURITY DEFINER evita recursión de RLS) ============
create or replace function public.is_group_member(gid uuid, uid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = uid);
$$;

create or replace function public.is_group_admin(gid uuid, uid uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_members where group_id = gid and user_id = uid and role = 'admin'
  );
$$;

-- Permiso efectivo: propietario = admin; si no, el mayor entre directo y grupos
create or replace function public.effective_permission(doc_id uuid, uid uuid)
returns public.doc_permission
language sql stable security definer set search_path = ''
as $$
  select case
    when d.owner_id = uid then 'admin'::public.doc_permission
    else (
      select max(s.permission)
      from public.document_shares s
      where s.document_id = d.id
        and (
          s.grantee_user_id = uid
          or s.grantee_group_id in (select gm.group_id from public.group_members gm where gm.user_id = uid)
        )
    )
  end
  from public.documents d
  where d.id = doc_id;
$$;

create or replace function public.has_permission(doc_id uuid, min_permission public.doc_permission)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.effective_permission(doc_id, (select auth.uid())) >= min_permission, false);
$$;

-- Perfiles que comparten grupo con el usuario (para mostrar nombres de miembros)
create or replace function public.shares_group_with(other uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members a
    join public.group_members b on a.group_id = b.group_id
    where a.user_id = (select auth.uid()) and b.user_id = other
  );
$$;

-- Búsqueda de usuario por correo exacto (para añadir miembros / compartir)
create or replace function public.lookup_user_by_email(p_email text)
returns table (id uuid, display_name text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.display_name
  from public.profiles p
  where (select auth.uid()) is not null and lower(p.email) = lower(trim(p_email))
  limit 1;
$$;

-- El creador de un grupo queda como administrador
create or replace function public.add_group_creator()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'admin');
  return new;
end;
$$;

create trigger groups_add_creator
  after insert on public.groups
  for each row execute function public.add_group_creator();

-- ============ Privilegios ============
revoke all on public.groups, public.group_members, public.documents, public.document_shares from anon;
revoke update on public.groups, public.group_members, public.documents, public.document_shares from authenticated;
grant select, insert, delete on public.groups, public.group_members, public.documents, public.document_shares to authenticated;
grant update (name) on public.groups to authenticated;
grant update (role) on public.group_members to authenticated;
grant update (title, doc_type, description, issued_at, expires_at, tags, reminder_days)
  on public.documents to authenticated;
grant update (permission) on public.document_shares to authenticated;

revoke execute on function public.lookup_user_by_email(text) from public, anon;
grant execute on function public.lookup_user_by_email(text) to authenticated;

-- ============ RLS ============
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;

-- profiles: también visibles los miembros de mis grupos
create policy "profiles_select_group_peers" on public.profiles
  for select to authenticated
  using (public.shares_group_with(id));

-- groups
create policy "groups_select" on public.groups
  for select to authenticated
  using (created_by = (select auth.uid()) or public.is_group_member(id, (select auth.uid())));
create policy "groups_insert" on public.groups
  for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy "groups_update" on public.groups
  for update to authenticated
  using (public.is_group_admin(id, (select auth.uid())))
  with check (public.is_group_admin(id, (select auth.uid())));
create policy "groups_delete" on public.groups
  for delete to authenticated
  using (public.is_group_admin(id, (select auth.uid())));

-- group_members
create policy "group_members_select" on public.group_members
  for select to authenticated
  using (public.is_group_member(group_id, (select auth.uid())));
create policy "group_members_insert" on public.group_members
  for insert to authenticated
  with check (public.is_group_admin(group_id, (select auth.uid())));
create policy "group_members_update" on public.group_members
  for update to authenticated
  using (public.is_group_admin(group_id, (select auth.uid())))
  with check (public.is_group_admin(group_id, (select auth.uid())));
create policy "group_members_delete" on public.group_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_group_admin(group_id, (select auth.uid()))
  );

-- documents
create policy "documents_select" on public.documents
  for select to authenticated
  using (public.has_permission(id, 'view'));
create policy "documents_insert" on public.documents
  for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "documents_update" on public.documents
  for update to authenticated
  using (public.has_permission(id, 'edit'))
  with check (public.has_permission(id, 'edit'));
create policy "documents_delete" on public.documents
  for delete to authenticated
  using (public.has_permission(id, 'admin'));

-- document_shares (el permiso otorgado nunca supera el propio)
create policy "document_shares_select" on public.document_shares
  for select to authenticated
  using (
    public.has_permission(document_id, 'share')
    or grantee_user_id = (select auth.uid())
    or (grantee_group_id is not null and public.is_group_member(grantee_group_id, (select auth.uid())))
  );
create policy "document_shares_insert" on public.document_shares
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and public.has_permission(document_id, 'share')
    and permission <= public.effective_permission(document_id, (select auth.uid()))
  );
create policy "document_shares_update" on public.document_shares
  for update to authenticated
  using (
    public.has_permission(document_id, 'share')
    and permission <= public.effective_permission(document_id, (select auth.uid()))
  )
  with check (
    public.has_permission(document_id, 'share')
    and permission <= public.effective_permission(document_id, (select auth.uid()))
  );
create policy "document_shares_delete" on public.document_shares
  for delete to authenticated
  using (
    public.has_permission(document_id, 'share')
    and permission <= public.effective_permission(document_id, (select auth.uid()))
  );
