-- Bucket privado para los archivos de documentos y sus políticas.
-- Ruta de objeto: {owner_id}/{document_id}/{archivo}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  52428800, -- 50 MB
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Extrae el id de documento (2.º segmento de la ruta) o null si no es un uuid válido
create or replace function public.storage_document_id(object_name text)
returns uuid
language sql immutable set search_path = ''
as $$
  select case
    when split_part(object_name, '/', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(object_name, '/', 2)::uuid
  end;
$$;

-- Leer: cualquiera con al menos permiso "view" sobre el documento
create policy "documents_objects_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and public.has_permission(public.storage_document_id(name), 'view')
  );

-- Subir: solo el propietario, dentro de su carpeta y para un documento suyo ya creado
create policy "documents_objects_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and exists (
      select 1 from public.documents d
      where d.id = public.storage_document_id(name)
        and d.owner_id = (select auth.uid())
    )
  );

-- Borrar: quien administra el documento
create policy "documents_objects_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and public.has_permission(public.storage_document_id(name), 'admin')
  );
