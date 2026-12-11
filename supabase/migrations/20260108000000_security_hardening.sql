-- Endurecimiento tras la revisión de seguridad

-- 1) anon no debe tener privilegios sobre ninguna tabla de la aplicación
--    (profiles conservaba los privilegios por defecto de Supabase; RLS ya lo bloqueaba, ahora también los privilegios)
revoke all on public.profiles from anon;

-- 2) Solo se puede compartir con grupos de los que se es miembro
drop policy "document_shares_insert" on public.document_shares;
create policy "document_shares_insert" on public.document_shares
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and public.has_permission(document_id, 'share')
    and permission <= public.effective_permission(document_id, (select auth.uid()))
    and (
      grantee_group_id is null
      or public.is_group_member(grantee_group_id, (select auth.uid()))
    )
  );
