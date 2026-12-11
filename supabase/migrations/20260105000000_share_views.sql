-- Vistas de compartición: con quién está compartido un documento y qué me compartieron

-- Solo quien puede compartir el documento ve sus accesos (incluye nombre/correo de los destinatarios)
create or replace function public.list_document_shares(p_doc uuid)
returns table (
  share_id uuid,
  grantee_kind text,
  grantee_id uuid,
  grantee_name text,
  grantee_email text,
  permission public.doc_permission,
  shared_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.id,
    case when s.grantee_user_id is not null then 'user' else 'group' end,
    coalesce(s.grantee_user_id, s.grantee_group_id),
    coalesce(nullif(p.display_name, ''), g.name),
    p.email,
    s.permission,
    s.created_at
  from public.document_shares s
  left join public.profiles p on p.id = s.grantee_user_id
  left join public.groups g on g.id = s.grantee_group_id
  where s.document_id = p_doc
    and public.has_permission(p_doc, 'share')
  order by s.created_at;
$$;

-- Documentos de otros a los que tengo acceso, con mi permiso efectivo y quién es el propietario
create or replace function public.shared_with_me()
returns table (
  document_id uuid,
  title text,
  doc_type public.doc_type,
  expires_at date,
  reminder_days integer,
  permission public.doc_permission,
  owner_name text,
  owner_email text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    d.id,
    d.title,
    d.doc_type,
    d.expires_at,
    d.reminder_days,
    public.effective_permission(d.id, (select auth.uid())),
    coalesce(nullif(o.display_name, ''), o.email),
    o.email
  from public.documents d
  join public.profiles o on o.id = d.owner_id
  where (select auth.uid()) is not null
    and d.owner_id <> (select auth.uid())
    and public.effective_permission(d.id, (select auth.uid())) is not null
  order by d.created_at desc;
$$;

revoke execute on function public.list_document_shares(uuid) from public, anon;
revoke execute on function public.shared_with_me() from public, anon;
grant execute on function public.list_document_shares(uuid) to authenticated;
grant execute on function public.shared_with_me() to authenticated;
