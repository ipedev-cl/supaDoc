# SupaDoc

Plataforma web para administrar documentos digitalizados (certificados, licencias, recetas, permisos), con fechas de expiración opcionales, grupos y permisos granulares, compartición interna, enlaces públicos temporales y envío por correo.

**Stack:** Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Supabase (Auth, Postgres con RLS, Storage privado) · Resend · Vercel.

La especificación y el plan de implementación viven en `openspec/changes/init-supadoc/`.

## Requisitos

- Node.js 20 o superior y npm
- Docker (solo para correr Supabase en local con la CLI)

## Puesta en marcha

```bash
npm ci
cp .env.example .env.local   # completar los valores
npm run dev                  # http://localhost:3000
```

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` | ESLint |
| `npm test` | Tests unitarios (Vitest) |
| `npm run test:e2e` | Tests end-to-end (Playwright). La primera vez: `npx playwright install chromium` |

## Variables de entorno

Ver `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` es solo de servidor: nunca debe llevar prefijo `NEXT_PUBLIC_`.

## Supabase

La CLI está instalada como devDependency (`npx supabase ...`). Las migraciones irán en `supabase/migrations/`.

```bash
npx supabase init     # una sola vez
npx supabase start    # stack local (requiere Docker)
npx supabase db reset # aplica migraciones
```

## Despliegue

Cada push a `main` se despliega en Vercel. Las variables de entorno se configuran en Vercel (Settings → Environment Variables).

## Pruebas end-to-end contra un entorno real

`e2e/flow.spec.ts` recorre subir → listar → enlace público → revocar → eliminar. Necesita una cuenta de prueba ya verificada:

```bash
E2E_EMAIL=prueba@correo.com E2E_PASSWORD=... E2E_BASE_URL=https://supa-doc.vercel.app npm run test:e2e
```

Sin esas variables se omite. Revisión de seguridad: `docs/security.md`; permisos: `docs/permissions.md`.
