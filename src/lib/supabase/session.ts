import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "./config";

/** Rutas accesibles sin sesión. */
export const PUBLIC_PATHS = ["/", "/login", "/register", "/forgot-password", "/auth", "/s", "/api/health", "/api/cron"];

export function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((p) => (p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(`${p}/`)));
}

/** Refresca la sesión y redirige a /login si la ruta es privada y no hay usuario. */
export async function updateSession(request: NextRequest) {
  try {
    return await refreshSession(request);
  } catch (error) {
    // Un fallo de Supabase no debe tumbar el sitio: rutas públicas siguen y las privadas van al login.
    console.error("updateSession falló", error);
    return configRedirect(request);
  }
}

function configRedirect(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname)) return NextResponse.next({ request });
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("error", "config");
  return NextResponse.redirect(url);
}

async function refreshSession(request: NextRequest) {
  // Si Supabase envía el código a la raíz (Site URL mal configurada), lo reenviamos al callback.
  const { pathname: current, searchParams } = request.nextUrl;
  if (current === "/" && searchParams.has("code")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  // Sin configuración no se puede validar sesión: las rutas públicas siguen disponibles y las privadas van al login.
  const env = getSupabaseEnv();
  if (!env) return configRedirect(request);

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    env.url,
    env.key,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user && (pathname === "/login" || pathname === "/register")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
