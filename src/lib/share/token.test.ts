import { describe, expect, it } from "vitest";
import { clientKey, generateToken, hashToken, isWellFormedToken } from "./token";

describe("token de enlace público", () => {
  it("es aleatorio, bien formado y distinto de su hash", () => {
    const a = generateToken();
    const b = generateToken();
    expect(a).not.toBe(b);
    expect(isWellFormedToken(a)).toBe(true);
    expect(a).toHaveLength(43);
    const h = hashToken(a);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain(a);
  });
  it("el hash es determinista", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).not.toBe(hashToken("abd"));
  });
  it("rechaza tokens mal formados", () => {
    expect(isWellFormedToken("corto")).toBe(false);
    expect(isWellFormedToken("a".repeat(43) + "!")).toBe(false);
    expect(isWellFormedToken("../../etc/passwd")).toBe(false);
  });
});

describe("clientKey", () => {
  it("usa la primera IP de x-forwarded-for sin guardarla en claro", () => {
    const k = clientKey("1.2.3.4, 5.6.7.8", null);
    expect(k).toBe(clientKey("1.2.3.4", "9.9.9.9"));
    expect(k).not.toContain("1.2.3.4");
    expect(clientKey("1.2.3.5", null)).not.toBe(k);
  });
});
