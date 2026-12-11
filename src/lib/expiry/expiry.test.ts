import { describe, expect, it, vi } from "vitest";
import { runExpiryNotifications, type ClaimedNotification } from "./notify";
import { isAuthorizedCron } from "./cron-auth";
import { escapeHtml, expiryEmail } from "../email/templates";

const n = (id: string): ClaimedNotification => ({
  notification_id: id,
  document_id: `doc-${id}`,
  title: `Doc ${id}`,
  expires_at: "2026-12-20",
  kind: "upcoming",
  owner_email: "a@test.dev",
  owner_name: "Ana",
});

describe("runExpiryNotifications", () => {
  it("envía cada aviso reclamado y no libera nada si todo sale bien", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const release = vi.fn();
    const r = await runExpiryNotifications({ claim: async () => [n("1"), n("2")], send, release }, "2026-12-11");
    expect(r).toEqual({ claimed: 2, sent: 2, failed: 0 });
    expect(send).toHaveBeenCalledTimes(2);
    expect(release).not.toHaveBeenCalled();
  });

  it("si un envío falla, libera solo ese reclamo y sigue con los demás", async () => {
    const send = vi.fn().mockImplementation(async (x: ClaimedNotification) => {
      if (x.notification_id === "1") throw new Error("proveedor caído");
    });
    const release = vi.fn().mockResolvedValue(undefined);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await runExpiryNotifications({ claim: async () => [n("1"), n("2")], send, release }, "2026-12-11");
    spy.mockRestore();
    expect(r).toEqual({ claimed: 2, sent: 1, failed: 1 });
    expect(release).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalledWith("1");
  });

  it("sin avisos pendientes no envía nada", async () => {
    const send = vi.fn();
    const r = await runExpiryNotifications({ claim: async () => [], send, release: vi.fn() }, "2026-12-11");
    expect(r).toEqual({ claimed: 0, sent: 0, failed: 0 });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("isAuthorizedCron", () => {
  const secret = "s".repeat(32);
  it("acepta solo el Bearer correcto", () => {
    expect(isAuthorizedCron(`Bearer ${secret}`, secret)).toBe(true);
    expect(isAuthorizedCron(`Bearer ${"x".repeat(32)}`, secret)).toBe(false);
    expect(isAuthorizedCron(`Bearer ${secret}extra`, secret)).toBe(false);
    expect(isAuthorizedCron(secret, secret)).toBe(false);
    expect(isAuthorizedCron(null, secret)).toBe(false);
  });
  it("rechaza todo si el secreto falta o es demasiado corto", () => {
    expect(isAuthorizedCron("Bearer ", undefined)).toBe(false);
    expect(isAuthorizedCron("Bearer corto", "corto")).toBe(false);
  });
});

describe("expiryEmail", () => {
  it("escapa HTML en el título y el nombre", () => {
    const { html } = expiryEmail({
      kind: "upcoming",
      title: '<script>alert("x")</script>',
      expiresAt: "2026-12-20",
      name: "<b>Ana</b>",
      link: "https://x.test/documents/1",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<b>Ana</b>");
  });
  it("distingue por vencer de vencido", () => {
    const base = { title: "Receta", expiresAt: "2026-12-20", name: "", link: "https://x.test" };
    expect(expiryEmail({ ...base, kind: "upcoming" }).subject).toContain("por vencer");
    expect(expiryEmail({ ...base, kind: "expired" }).subject).toContain("venció");
  });
  it("escapeHtml cubre comillas y ampersands", () => {
    expect(escapeHtml(`a&b"c'd`)).toBe("a&amp;b&quot;c&#39;d");
  });
});

import { documentEmail, groupInviteEmail } from "../email/templates";

describe("plantillas de correo", () => {
  it("el correo de documento escapa el mensaje y menciona la expiración", () => {
    const { html, subject } = documentEmail({
      senderName: "Ana",
      title: "Receta",
      message: "<img src=x onerror=alert(1)>",
      url: "https://x.test/s/abc",
      expiresAt: new Date("2026-12-20T00:00:00Z"),
    });
    expect(subject).toContain("Ana");
    expect(html).not.toContain("<img");
    expect(html).toContain("https://x.test/s/abc");
    expect(html).toContain("vence el");
  });
  it("la invitación a grupo incluye el enlace de registro", () => {
    const { html, subject } = groupInviteEmail({ inviterName: "Ana", groupName: "Familia <3", registerUrl: "https://x.test/register" });
    expect(subject).toContain("Familia");
    expect(html).toContain("https://x.test/register");
    expect(html).toContain("Familia &lt;3");
  });
});
