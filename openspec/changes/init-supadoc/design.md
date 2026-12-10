# Design

## Context

Proyecto greenfield: no hay código previo. Los requisitos de comportamiento están en `specs/`; la motivación en `proposal.md`. Restricciones que moldean el diseño:

- Supabase Free Tier: 1 GB Storage, 50 MB por archivo, 500 MB de BD, el proyecto se pausa tras ~7 días sin actividad.
- Vercel Hobby: cron como máximo una vez al día; funciones serverless con tiempo limitado.
- Resend gratuito: para enviar a terceros se necesita un dominio verificado; límites diarios/mensuales.
- Datos sensibles (salud, identidad): la seguridad debe vivir en la base de datos, no solo en la UI.

## Goals / Non-Goals

**Goals:**
- Autorización única y verificable en Postgres (RLS) que cubra tablas y Storage.
- Archivos nunca públicos; acceso solo por URLs firmadas de vida corta.
- Enlaces públicos revocables sin exponer service-role al navegador.
- Operación dentro de los límites del plan gratuito.

**Non-Goals:**
- OCR, firma electrónica, versionado de archivos, multi-organización, cifrado de extremo a extremo.
- Antivirus de archivos (se mitiga con lista blanca de tipos/tamaño).

## Decisions

**D1. Estructura:** app Next.js (App Router, TypeScript) en la raíz del repo `supaDoc`; migraciones SQL versionadas en `supabase/migrations/` y aplicadas con Supabase CLI. Alternativa: monorepo — descartado por exceso para v1.

**D2. Modelo de datos (esquema `public`):** `profiles` (1:1 con `auth.users`), `documents` (owner_id, title, doc_type enum, description, issued_at, expires_at NULL, tags text[], storage_path, mime, size, reminder_days), `groups`, `group_members` (role admin|member), `document_shares` (document_id, grantee_user_id XOR grantee_group_id, permission), `share_links` (document_id, token_hash, expires_at, revoked_at, max_views, view_count, allow_download, last_accessed_at), `email_logs`, `expiry_notifications` (document_id, kind, sent_at; único por documento+tipo+fecha de expiración para idempotencia).

**D3. Permisos:** enum ordenado `view < download < edit < share < admin`. Función SQL `SECURITY DEFINER` `effective_permission(doc_id, user_id)` (propietario = admin; máximo entre directo y grupos). Las políticas RLS de `documents`, `document_shares`, `share_links` y `storage.objects` usan esa función; evita recursión de RLS entre `group_members` y tablas dependientes. Alternativa: autorizar en el servidor Next.js — descartado, eludible vía API de datos de Supabase.

**D4. Storage:** bucket privado `documents`, ruta `{owner_id}/{document_id}/{filename-sanitizado}`. Subida desde el servidor/cliente con política de INSERT limitada a la carpeta propia; lectura mediante `createSignedUrl` (60–300 s) tras comprobar `effective_permission` (view para previsualizar, download para descargar). Validación de MIME/tamaño en cliente, servidor y configuración del bucket.

**D5. Enlaces públicos:** token de 32 bytes aleatorios (base64url); solo se guarda su SHA-256. La ruta `/s/[token]` es un Route Handler del servidor que usa el cliente service-role (solo servidor) para validar hash, expiración, revocación y `max_views`, incrementar contadores de forma atómica (UPDATE condicional) y emitir una URL firmada corta. Rate limiting básico por IP (tabla/contador en Postgres, ya que Free Tier evita añadir Redis). Alternativa: Supabase signed URL larga como enlace — descartada porque no se revoca ni cuenta accesos.

**D6. Expiración y avisos:** el estado se deriva en consultas/vista (`expires_at` vs `now()` y `reminder_days`), sin columna mutable. Un cron diario (Vercel Cron → Route Handler protegido por `CRON_SECRET`) busca documentos que entraron en ventana o vencieron, envía correo y registra en `expiry_notifications`. Alternativa: `pg_cron` + Edge Function — válida, pero se prefiere Vercel Cron para mantener la lógica en un solo lugar; además el cron diario evita la pausa por inactividad del proyecto Supabase.

**D7. Correo:** Resend desde Route Handlers/Server Actions, plantillas con React Email. Los correos de Auth (verificación, reset) usan el SMTP de Resend configurado en Supabase. El correo de documento lleva un enlace de D5, nunca adjunto. Cada envío se registra en `email_logs` con su resultado.

**D8. UI y acceso a datos:** shadcn/ui + Tailwind; `@supabase/ssr` con cliente de servidor por request y middleware que refresca sesión y protege rutas. Validación de entradas con Zod. Mutaciones por Server Actions.

**D9. Pruebas:** tests de RLS con pgTAP o scripts SQL por rol; Vitest para lógica; Playwright para flujos críticos (subir, compartir, enlace público, revocación).

## Risks / Trade-offs

- [Recursión/fugas en RLS] → funciones `SECURITY DEFINER` con `search_path` fijo y tests de RLS por rol, incluyendo acceso directo a Storage.
- [1 GB de Storage se agota] → límite de 50 MB, mostrar uso por usuario, documentar la ruta de migración a plan Pro.
- [Pausa del proyecto Supabase por inactividad] → cron diario que genera actividad; documentar reactivación.
- [Resend sin dominio verificado solo envía al propio titular] → requisito de configuración documentado; tarea explícita de verificar dominio antes de producción.
- [Cron diario limita precisión de avisos] → aceptable: los avisos son por día.
- [Enlace público filtrado] → expiración obligatoria ≤30 días, revocación, límite de accesos, token con hash y respuesta genérica.
- [URL firmada ya emitida sigue válida tras revocar] → vida de 60–300 s documentada como ventana máxima.
- [service-role mal expuesto] → uso exclusivo en módulos de servidor (`server-only`), nunca con prefijo `NEXT_PUBLIC_`.

## Migration Plan

Sin datos previos. Orden: crear proyecto Supabase → aplicar migraciones → configurar buckets, SMTP y variables en Vercel → desplegar → verificar dominio en Resend. Rollback: revertir despliegue en Vercel; las migraciones se escriben aditivas, con migración inversa para cada cambio de esquema.

## Open Questions

- Región del proyecto Supabase y dominio de envío concreto (se definen al aprovisionar; no alteran specs).
- Política exacta de contraseñas y límites numéricos de rate limiting (se ajustan en implementación).

**Supuestos registrados:** solo correo/contraseña (sin OAuth); idioma de la UI en español; la app se crea en este repositorio; ventana de aviso por defecto 30 días.
