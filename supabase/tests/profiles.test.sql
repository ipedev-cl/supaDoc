-- pgTAP: ejecutar con `npx supabase test db`
begin;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data, instance_id, aud, role)
values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.dev', '{"display_name":"Ana"}', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@test.dev', '{}', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Ana', 'el trigger crea el perfil con el nombre indicado');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000b2'), 'b', 'sin nombre usa la parte local del correo');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 1, 'un usuario solo ve su propio perfil');

update public.profiles set display_name = 'Ana M' where id = '00000000-0000-0000-0000-0000000000a1';
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Ana M', 'el titular edita su nombre');

update public.profiles set display_name = 'Hack' where id = '00000000-0000-0000-0000-0000000000b2';
select is((select count(*)::int from public.profiles where display_name = 'Hack'), 0, 'no puede editar el perfil de otro');

select throws_ok(
  $$ update public.profiles set email = 'x@x.dev' where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '42501', null, 'no puede cambiar el correo');

select * from finish();
rollback;
