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
