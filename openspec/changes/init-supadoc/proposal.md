# Proposal

## Why

Las personas y equipos acumulan documentos digitalizados sensibles (certificados médicos, licencias médicas, recetas, certificados educacionales, licencias de conducir, permisos de circulación) dispersos en correos y carpetas, sin control de quién los ve, sin aviso cuando vencen y sin una forma segura de compartirlos. SupaDoc centraliza estos documentos con control de acceso granular y compartición controlada, usando un stack de costo cero (Supabase Free Tier + Vercel).

## What Changes

Proyecto greenfield (no existe código aún). Se crea la plataforma web SupaDoc:

- Autenticación y perfiles de usuario (Supabase Auth).
- Carga, catalogación, visualización y descarga de documentos digitalizados (PDF/imágenes) en almacenamiento privado, con tipo de documento y metadatos.
- Fecha de expiración **opcional** por documento, con estados (vigente / por vencer / vencido) y avisos por correo.
- Grupos de usuarios y permisos granulares (ver, descargar, editar, compartir, administrar) sobre documentos, aplicados a nivel de base de datos con RLS.
- Compartición interna con usuarios y grupos.
- Enlaces públicos temporales con expiración y revocación, sin requerir cuenta.
- Envío de documentos/enlaces por correo (Resend).
- Despliegue en Vercel; Next.js (App Router), TypeScript, Tailwind, shadcn/ui.

Fuera de alcance (v1): OCR/extracción automática de datos, firma electrónica, app móvil nativa, facturación/multi-tenant de pago, versionado de documentos.

## Capabilities

### New Capabilities
- `user-access`: registro, inicio/cierre de sesión, recuperación de contraseña y perfil de usuario.
- `document-management`: carga, catálogo por tipo, metadatos, búsqueda/filtrado, vista previa, descarga y eliminación de documentos.
- `document-expiration`: fecha de expiración opcional, estado derivado y recordatorios de vencimiento.
- `groups-permissions`: grupos, membresía, roles y permisos granulares sobre documentos.
- `internal-sharing`: compartir documentos con usuarios y grupos internos y revocar el acceso.
- `public-share-links`: enlaces públicos temporales con expiración, límite opcional y revocación.
- `email-delivery`: envío por correo de documentos/enlaces y avisos, con registro de envíos.

### Modified Capabilities
<!-- Ninguna: no existen specs previas. -->

## Impact

- Código nuevo: aplicación Next.js, migraciones SQL de Supabase (tablas, RLS, buckets), Route Handlers/Server Actions, plantillas de correo.
- Servicios externos: Supabase (Auth, Postgres, Storage, y programación de tareas), Resend, Vercel.
- Restricciones del Free Tier: 1 GB de Storage, 50 MB por archivo, pausa por inactividad del proyecto, límites de Resend (dominio verificado requerido para enviar a terceros) y de cron en Vercel Hobby (1 ejecución diaria).
- Datos sensibles (salud, identidad): requiere buckets privados, RLS estricta y enlaces firmados de corta duración.
