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
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      const pub = await updateSession(new NextRequest("http://localhost/"));
      expect(pub.status).toBe(200);
      const priv = await updateSession(new NextRequest("http://localhost/dashboard"));
      expect(priv.status).toBe(307);
      expect(priv.headers.get("location")).toContain("/login?error=config");
    } finally {
      if (url) process.env.NEXT_PUBLIC_SUPABASE_URL = url;
      if (key) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = key;
    }
  });
});
