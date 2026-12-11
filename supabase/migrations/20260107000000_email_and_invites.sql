-- Registro de envíos de correo e invitaciones a grupos para usuarios aún no registrados

create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references public.profiles (id) on delete set null,
  document_id uuid references public.documents (id) on delete set null,
  recipient text not null,
  kind text not null check (kind in ('document', 'group_invite', 'expiry')),
  status text not null check (status in ('sent', 'failed')),
  error text,
  created_at timestamptz not null default now()
);
create index email_logs_sender_idx on public.email_logs (sender_id, created_at desc);
create index email_logs_document_idx on public.email_logs (document_id, created_at desc);

alter table public.email_logs enable row level security;
revoke all on public.email_logs from anon, authenticated;
grant select, insert on public.email_logs to authenticated;

-- Quien originó el envío ve su historial; quien administra el documento ve los envíos de ese documento
create policy "email_logs_select" on public.email_logs
  for select to authenticated
  using (
    sender_id = (select auth.uid())
    or (document_id is not null and public.has_permission(document_id, 'share'))
  );
create policy "email_logs_insert" on public.email_logs
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and (document_id is null or public.has_permission(document_id, 'share'))
  );

-- Invitaciones pendientes: se aplican cuando la persona verifica su correo
create table public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  email text not null check (email = lower(email)),
  invited_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (group_id, email)
);
create index group_invites_email_idx on public.group_invites (email);

alter table public.group_invites enable row level security;
revoke all on public.group_invites from anon, authenticated;
grant select, insert, delete on public.group_invites to authenticated;

create policy "group_invites_select" on public.group_invites
  for select to authenticated
  using (public.is_group_admin(group_id, (select auth.uid())));
create policy "group_invites_insert" on public.group_invites
  for insert to authenticated
  with check (invited_by = (select auth.uid()) and public.is_group_admin(group_id, (select auth.uid())));
create policy "group_invites_delete" on public.group_invites
  for delete to authenticated
  using (public.is_group_admin(group_id, (select auth.uid())));

-- Al verificar el correo se aceptan las invitaciones pendientes de ese correo
create or replace function public.accept_group_invites()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null
     and (tg_op = 'INSERT' or old.email_confirmed_at is null) then
    insert into public.group_members (group_id, user_id)
    select i.group_id, new.id
    from public.group_invites i
    where i.email = lower(new.email)
    on conflict do nothing;

    delete from public.group_invites where email = lower(new.email);
  end if;
  return new;
end;
$$;

-- Después de handle_new_user (orden alfabético de triggers): el perfil ya existe al insertar
create trigger zz_accept_group_invites_insert
  after insert on auth.users
  for each row execute function public.accept_group_invites();

create trigger zz_accept_group_invites_confirm
  after update of email_confirmed_at on auth.users
  for each row execute function public.accept_group_invites();
