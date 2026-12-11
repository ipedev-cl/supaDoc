-- Un grupo no puede quedarse sin administradores

create or replace function public.protect_last_group_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Solo importa si se quita o degrada a un administrador
  if old.role <> 'admin' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.role = 'admin' then
    return new;
  end if;

  -- Si el grupo o el perfil ya no existen (borrado en cascada), se permite
  if not exists (select 1 from public.groups where id = old.group_id)
     or not exists (select 1 from public.profiles where id = old.user_id) then
    return coalesce(new, old);
  end if;

  if not exists (
    select 1 from public.group_members
    where group_id = old.group_id and role = 'admin' and user_id <> old.user_id
  ) then
    raise exception 'No puedes dejar el grupo sin administradores' using errcode = 'P0001';
  end if;

  return coalesce(new, old);
end;
$$;

create trigger group_members_protect_last_admin
  before delete or update of role on public.group_members
  for each row execute function public.protect_last_group_admin();
