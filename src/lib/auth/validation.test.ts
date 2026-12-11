import { describe, expect, it } from "vitest";
import { passwordSchema, registerSchema, safeNextPath } from "./validation";
import { isPublicPath } from "../supabase/session";

describe("passwordSchema", () => {
  it("rechaza contraseñas débiles", () => {
    expect(passwordSchema.safeParse("corta1").success).toBe(false);
    expect(passwordSchema.safeParse("sinnumeros").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
  });
  it("acepta una contraseña válida", () => {
    expect(passwordSchema.safeParse("segura123").success).toBe(true);
  });
});

describe("registerSchema", () => {
  it("normaliza el correo", () => {
    const r = registerSchema.parse({ displayName: " Ana ", email: " ANA@Test.dev ", password: "segura123" });
    expect(r.email).toBe("ana@test.dev");
    expect(r.displayName).toBe("Ana");
  });
});

describe("safeNextPath", () => {
  it("solo acepta rutas internas", () => {
    expect(safeNextPath("/documents")).toBe("/documents");
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });
});

describe("isPublicPath", () => {
  it("distingue rutas públicas y privadas", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/s/abc")).toBe(true);
    expect(isPublicPath("/auth/callback")).toBe(true);
    expect(isPublicPath("/dashboard")).toBe(false);
    expect(isPublicPath("/profile")).toBe(false);
    expect(isPublicPath("/login-evil")).toBe(false);
  });
});

describe("proxy sin configuración de Supabase", () => {
  it("deja pasar rutas públicas y redirige las privadas a /login?error=config", async () => {
    const { NextRequest } = await import("next/server");
    const { updateSession } = await import("../supabase/session");
    const names = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_URL", "SUPABASE_ANON_KEY"];
    const saved = names.map((n) => process.env[n]);
    names.forEach((n) => delete process.env[n]);
    try {
      const pub = await updateSession(new NextRequest("http://localhost/"));
      expect(pub.status).toBe(200);
      const priv = await updateSession(new NextRequest("http://localhost/dashboard"));
      expect(priv.status).toBe(307);
      expect(priv.headers.get("location")).toContain("/login?error=config");
    } finally {
      names.forEach((n, i) => {
        if (saved[i] !== undefined) process.env[n] = saved[i];
      });
    }
  });
});

describe("getSupabaseEnv", () => {
  it("acepta SUPABASE_URL/SUPABASE_ANON_KEY como alternativa", async () => {
    const { getSupabaseEnv } = await import("../supabase/config");
    const names = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_URL", "SUPABASE_ANON_KEY"];
    const saved = names.map((n) => process.env[n]);
    names.forEach((n) => delete process.env[n]);
    try {
      expect(getSupabaseEnv()).toBeNull();
      process.env.SUPABASE_URL = "https://x.supabase.co";
      process.env.SUPABASE_ANON_KEY = "k";
      expect(getSupabaseEnv()).toEqual({ url: "https://x.supabase.co", key: "k" });
    } finally {
      names.forEach((n, i) => {
        if (saved[i] === undefined) delete process.env[n];
        else process.env[n] = saved[i];
      });
    }
  });
});

describe("normalizeSupabaseUrl", () => {
  it("normaliza y valida", async () => {
    const { normalizeSupabaseUrl: n } = await import("../supabase/config");
    expect(n("https://abc.supabase.co/")).toBe("https://abc.supabase.co");
    expect(n(" \"https://abc.supabase.co/rest/v1\" ")).toBe("https://abc.supabase.co");
    expect(n("abc.supabase.co")).toBeNull();
    expect(n("")).toBeNull();
    expect(n(undefined)).toBeNull();
  });
});

describe("código de confirmación en la raíz", () => {
  it("redirige /?code= a /auth/callback", async () => {
    const { NextRequest } = await import("next/server");
    const { updateSession } = await import("../supabase/session");
    const saved = [process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY];
    process.env.SUPABASE_URL = "https://x.supabase.co";
    process.env.SUPABASE_ANON_KEY = "k".repeat(30);
    try {
      const res = await updateSession(new NextRequest("http://localhost/?code=abc"));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost/auth/callback?code=abc");
    } finally {
      if (saved[0] === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = saved[0];
      if (saved[1] === undefined) delete process.env.SUPABASE_ANON_KEY; else process.env.SUPABASE_ANON_KEY = saved[1];
    }
  });
});
