-- Avisos de vencimiento: preferencia del usuario, registro de avisos y reclamo atómico

alter table public.profiles
  add column expiry_reminders boolean not null default true;

-- El titular puede editar su nombre y activar/desactivar avisos (el resto sigue protegido)
grant update (expiry_reminders) on public.profiles to authenticated;

create table public.expiry_notifications (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  kind text not null check (kind in ('upcoming', 'expired')),
  expires_on date not null,
  created_at timestamptz not null default now(),
  -- Idempotencia: un aviso por documento, tipo y fecha de expiración
  unique (document_id, kind, expires_on)
);

alter table public.expiry_notifications enable row level security;
revoke all on public.expiry_notifications from anon, authenticated;

-- Reclama (registra y devuelve) los avisos que aún no se enviaron.
--  - upcoming: expira dentro de la ventana de aviso (reminder_days, 30 por defecto), incluido el día de expiración
--  - expired: venció en los últimos 7 días (evita avisar de documentos antiguos la primera vez)
-- Respeta la preferencia expiry_reminders del propietario.
create or replace function public.claim_expiry_notifications(p_today date)
returns table (
  notification_id uuid,
  document_id uuid,
  title text,
  expires_at date,
  kind text,
  owner_email text,
  owner_name text
)
language sql
security definer
set search_path = ''
as $$
  with due as (
    select
      d.id as doc_id,
      d.title as doc_title,
      d.expires_at as doc_expires,
      case when d.expires_at < p_today then 'expired' else 'upcoming' end as doc_kind,
      p.email as email,
      p.display_name as name
    from public.documents d
    join public.profiles p on p.id = d.owner_id
    where d.expires_at is not null
      and p.expiry_reminders
      and (
        (d.expires_at >= p_today and d.expires_at - p_today <= coalesce(d.reminder_days, 30))
        or (d.expires_at < p_today and d.expires_at >= p_today - 7)
      )
  ),
  claimed as (
    insert into public.expiry_notifications (document_id, kind, expires_on)
    select doc_id, doc_kind, doc_expires from due
    on conflict (document_id, kind, expires_on) do nothing
    returning id, document_id as claimed_doc, kind as claimed_kind
  )
  select c.id, due.doc_id, due.doc_title, due.doc_expires, due.doc_kind, due.email, due.name
  from claimed c
  join due on due.doc_id = c.claimed_doc and due.doc_kind = c.claimed_kind;
$$;

-- Si el envío falla se libera el reclamo para reintentar en la siguiente ejecución
create or replace function public.release_expiry_notification(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.expiry_notifications where id = p_id;
$$;

-- Solo el service role (cron en el servidor) puede ejecutarlas
revoke execute on function public.claim_expiry_notifications(date) from public, anon, authenticated;
revoke execute on function public.release_expiry_notification(uuid) from public, anon, authenticated;
grant execute on function public.claim_expiry_notifications(date) to service_role;
grant execute on function public.release_expiry_notification(uuid) to service_role;
