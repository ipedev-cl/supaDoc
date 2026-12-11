# Tasks

## 1. Scaffolding y entorno

- [x] 1.1 Crear app Next.js (App Router, TypeScript, Tailwind) y verificar que `npm run dev` y `npm run build` funcionan
- [x] 1.2 Inicializar shadcn/ui y componentes base (button, input, dialog, table, toast) y verificar que se renderizan en una página de prueba
- [ ] 1.3 Configurar Supabase CLI (`supabase init`), `.env.example` con variables (URL, anon key, service-role, RESEND_API_KEY, CRON_SECRET, APP_URL) y verificar que `.env*` está en `.gitignore`
- [x] 1.4 Configurar ESLint, Vitest y Playwright y verificar que un test de ejemplo pasa en cada uno
- [x] 1.5 Escribir README con setup local y verificar que los comandos documentados funcionan desde cero

## 2. Autenticación y perfiles (user-access)

- [x] 2.1 Migración de `profiles` con trigger de alta desde `auth.users` y RLS (solo titular edita); verificar con test SQL
- [x] 2.2 Clientes `@supabase/ssr` (servidor/cliente) y middleware de protección de rutas; verificar con test e2e que una ruta privada redirige a login
- [ ] 2.3 Páginas de registro, login, logout, verificación de correo y recuperación/reset de contraseña; verificar con e2e de registro y login
- [ ] 2.4 Página de perfil (editar nombre) y verificar que el cambio se refleja

## 3. Modelo de datos y permisos (groups-permissions)

- [x] 3.1 Migración de `groups`, `group_members`, `documents`, `document_shares` y enums (tipo de documento, permiso); verificar que `supabase db reset` aplica sin errores
- [x] 3.2 Función `effective_permission` (`SECURITY DEFINER`, `search_path` fijo) y políticas RLS de todas las tablas; verificar con tests SQL por rol (propietario, miembro de grupo, directo, ajeno, anónimo)
- [ ] 3.3 UI de grupos: crear, listar, añadir/quitar miembros por correo, roles; verificar con e2e que remover a un miembro revoca su acceso
- [x] 3.4 Documentar el modelo de permisos en `docs/permissions.md` y verificar que coincide con los tests de 3.2

## 4. Gestión de documentos (document-management)

- [x] 4.1 Bucket privado `documents` con límite 50 MB, MIME permitidos y políticas de `storage.objects` basadas en `effective_permission`; verificar con tests que un tercero no lee ni escribe objetos ajenos
- [x] 4.2 Flujo de carga (validación Zod cliente/servidor, ruta `{owner}/{doc}/{file}`) y verificar rechazo de tipo/tamaño inválidos
- [ ] 4.3 Listado con búsqueda por título/etiqueta y filtros por tipo y vigencia; verificar que solo aparecen documentos accesibles
- [ ] 4.4 Detalle con vista previa (PDF/imagen), descarga por URL firmada de vida corta y edición de metadatos según permiso; verificar con e2e para permisos view/download/edit
- [ ] 4.5 Eliminación (archivo, comparticiones, enlaces) y verificar que no quedan objetos ni filas huérfanas

## 5. Expiración y avisos (document-expiration)

- [ ] 5.1 Campo `expires_at` opcional y `reminder_days` en formularios; vista/función de estado derivado; verificar con tests unitarios de los cuatro estados y bordes de fecha
- [ ] 5.2 Indicadores de estado y filtro por vigencia en la UI; verificar con e2e
- [ ] 5.3 Tabla `expiry_notifications` y Route Handler de cron protegido por `CRON_SECRET` que envía avisos idempotentes; verificar que dos ejecuciones seguidas envían un solo correo
- [ ] 5.4 `vercel.json` con cron diario y preferencia de aviso por usuario (días o desactivado); verificar que con aviso desactivado no se envía

## 6. Compartición interna (internal-sharing)

- [ ] 6.1 Server Actions para otorgar, cambiar y revocar accesos a usuarios/grupos con tope de permiso (sin escalada); verificar con tests de rechazo de escalada
- [ ] 6.2 UI de diálogo "Compartir" y vista "Compartidos conmigo"; verificar con e2e de compartir con grupo y revocar

## 7. Enlaces públicos (public-share-links)

- [ ] 7.1 Migración de `share_links` (hash de token, expiración, revocación, max_views, allow_download, contadores); verificar RLS: solo quien tiene permiso "compartir" los gestiona
- [ ] 7.2 Cliente service-role en módulo `server-only` y generación de token + hash; verificar con test unitario que el token en claro nunca se persiste
- [ ] 7.3 Route Handler `/s/[token]`: validación atómica de vigencia/revocación/límite, respuesta genérica de no disponible, URL firmada corta; verificar con tests de enlace activo, expirado, revocado y límite alcanzado
- [ ] 7.4 Rate limiting por origen para `/s/[token]`; verificar con test que el exceso de intentos se bloquea
- [ ] 7.5 UI de creación/listado/revocación de enlaces (expiración obligatoria ≤30 días, opciones); verificar con e2e de crear, abrir anónimo y revocar

## 8. Envío por correo (email-delivery)

- [ ] 8.1 Integrar Resend, plantillas React Email (documento, aviso de vencimiento, invitación a grupo) y tabla `email_logs`; verificar con test que cada envío se registra con su resultado
- [ ] 8.2 Diálogo "Enviar por correo" (varios destinatarios, mensaje, vigencia) que crea el enlace temporal; verificar validación de correos inválidos y envío exitoso (mock de Resend)
- [ ] 8.3 Manejo de fallos y reintento sin perder el enlace, y límite de envíos por usuario; verificar con test de fallo del proveedor
- [ ] 8.4 Configurar SMTP de Resend en Supabase Auth para correos de verificación/reset y verificar recepción en entorno de prueba

## 9. Despliegue e integración final

- [ ] 9.1 Provisionar proyecto Supabase, aplicar migraciones y configurar variables y dominio verificado en Resend; verificar `supabase db push` sin errores
- [ ] 9.2 Desplegar en Vercel con variables de entorno y cron; verificar que el despliegue de producción carga y el cron responde 200 con `CRON_SECRET`
- [ ] 9.3 Ejecutar la suite e2e completa contra el entorno de staging/producción (subir, compartir, enlace público, revocar, aviso de vencimiento) y verificar que pasa
- [ ] 9.4 Revisión de seguridad: ningún bucket público, service-role ausente del bundle del cliente, RLS habilitada en todas las tablas; verificar con checklist documentado en `docs/security.md`
