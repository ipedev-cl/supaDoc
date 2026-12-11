import { beforeEach, describe, expect, it, vi } from "vitest";

const sendEmail = vi.fn();
vi.mock("./send", () => ({ sendEmail: (...a: unknown[]) => sendEmail(...a) }));

import { remainingEmailQuota, sendLogged } from "./send-logged";
import { HOURLY_EMAIL_LIMIT } from "./validation";

function fakeSupabase(count = 0) {
  const inserted: Record<string, unknown>[] = [];
  const query = { eq: () => query, gte: () => Promise.resolve({ count }) };
  const client = {
    from: () => ({
      insert: (row: Record<string, unknown>) => {
        inserted.push(row);
        return Promise.resolve({ error: null });
      },
      select: () => query,
    }),
  };
  return { client: client as never, inserted };
}

const base = { senderId: "u1", documentId: "d1", kind: "document" as const, to: "a@test.dev", subject: "s", html: "<p>x</p>" };

beforeEach(() => {
  sendEmail.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("sendLogged", () => {
  it("registra un envío exitoso como 'sent'", async () => {
    sendEmail.mockResolvedValue(undefined);
    const { client, inserted } = fakeSupabase();
    expect(await sendLogged(client, base)).toBe(true);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({ recipient: "a@test.dev", status: "sent", error: null, document_id: "d1" });
  });

  it("si el proveedor falla registra 'failed' con el motivo y devuelve false", async () => {
    sendEmail.mockRejectedValue(new Error("Resend respondió 403: dominio no verificado"));
    const { client, inserted } = fakeSupabase();
    expect(await sendLogged(client, base)).toBe(false);
    expect(inserted[0]).toMatchObject({ status: "failed" });
    expect(String(inserted[0].error)).toContain("dominio no verificado");
  });
});

describe("remainingEmailQuota", () => {
  it("descuenta los envíos de la última hora", async () => {
    expect(await remainingEmailQuota(fakeSupabase(5).client, "u1")).toBe(HOURLY_EMAIL_LIMIT - 5);
  });
  it("nunca baja de cero", async () => {
    expect(await remainingEmailQuota(fakeSupabase(HOURLY_EMAIL_LIMIT + 10).client, "u1")).toBe(0);
  });
});
