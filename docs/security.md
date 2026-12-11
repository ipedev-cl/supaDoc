# Revisión de seguridad

Checklist de seguridad de SupaDoc. Lo marcado como **automático** se verifica con `npm test` o `npm run check:bundle` en cada cambio; lo marcado como **manual** debe revisarse en Supabase/Vercel.

## Datos y acceso

| Control | Cómo se verifica |
| --- | --- |
| RLS habilitada en **todas** las tablas de `public` | Automático: `src/db/rls.test.ts` → "todas las tablas de public tienen RLS habilitada" |
| `anon` sin privilegios sobre tablas de `public` | Automático: "anon no tiene ningún privilegio…" |
| Funciones `SECURITY DEFINER` con `search_path` fijo | Automático: "ninguna función SECURITY DEFINER sin search_path fijo" |
| Permisos por documento aplicados en la base de datos (no solo en la UI) | Automático: suites "RLS de documentos" y "RLS de comparticiones" |
| Sin escalada de permisos al compartir; solo con grupos propios | Automático: "no se puede compartir con un grupo del que no se es miembro" |
| Bucket `documents` privado, 50 MB, solo PDF/JPG/PNG/WEBP | Automático: "el bucket es privado…". Manual: Supabase → Storage → `documents` → *Public* desactivado |
| Archivos solo por URL firmada de vida corta (60–300 s) | Revisión de código: `src/app/(app)/documents/[id]`, `src/lib/share/resolve.ts` |

## Enlaces públicos

| Control | Cómo se verifica |
| --- | --- |
| Token de 256 bits aleatorio; solo se guarda su hash SHA-256 | Automático: `src/lib/share/token.test.ts` y columna `token_hash` sin permiso de lectura (`rls.test.ts`) |
| Expiración obligatoria, máximo 30 días | Automático: restricción `share_link_expiry` probada |
| Revocación y límite de accesos | Automático: suite "enlaces públicos" |
| Respuesta genérica (sin distinguir vencido/revocado/inexistente) | Revisión de código: `src/app/s/[token]/page.tsx` |
| Límite de intentos fallidos por origen (IP solo como hash) | Automático: "limitador: bloquea tras superar los fallos…" |
| Páginas `/s/*` con `noindex` y `Referrer-Policy: no-referrer` | Revisión de código |

## Secretos

| Control | Cómo se verifica |
| --- | --- |
| Ningún secreto de servidor en el bundle del navegador | Automático: `npm run build && npm run check:bundle` |
| `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` y `CRON_SECRET` solo en Vercel, sin prefijo `NEXT_PUBLIC_` | Manual: Vercel → Settings → Environment Variables |
| Cliente service-role solo en módulos `server-only` | Revisión de código: `src/lib/supabase/admin.ts` |
| Endpoint de cron protegido con `CRON_SECRET` (comparación en tiempo constante) | Automático: `src/lib/expiry/expiry.test.ts` |
| `.env*` fuera del repositorio (salvo `.env.example`) | `.gitignore` |

## Cabeceras HTTP

`next.config.ts` añade `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` y `Permissions-Policy` en todas las rutas.

## Autenticación

- Verificación de correo obligatoria. Respuestas idénticas al registrarse con un correo existente y al pedir restablecer contraseña.
- Redirecciones `?next=` restringidas a rutas internas (`safeNextPath`).
- Las invitaciones a grupos solo se aplican cuando el correo está verificado.

## Pendientes y limitaciones conocidas

- **`view` frente a `download`:** técnicamente quien puede ver un archivo recibe sus bytes. Ver `docs/permissions.md`.
- **Filtros de correo (SafeLinks, antivirus):** pueden abrir un enlace antes que el destinatario y consumir un acceso.
- **No hay antivirus de archivos:** solo se restringen tipo y tamaño.
- **Rate limiting:** cubre solo los accesos fallidos a enlaces públicos; el resto depende de los límites de Supabase y Resend.
- **Supabase Auth:** revisar en el panel *Authentication → Providers → Email* la política de contraseñas y la protección contra bots (CAPTCHA) si la app se abre al público.
