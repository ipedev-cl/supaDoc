import { describe, expect, it } from "vitest";
import { parseEmails } from "./validation";

describe("parseEmails", () => {
  it("separa por distintos delimitadores, normaliza y deduplica", () => {
    const r = parseEmails("Ana@Test.dev, ana@test.dev; beto@test.dev\nclara@test.dev");
    expect(r.valid).toEqual(["ana@test.dev", "beto@test.dev", "clara@test.dev"]);
    expect(r.invalid).toEqual([]);
  });
  it("identifica las direcciones inválidas", () => {
    const r = parseEmails("ok@test.dev, no-es-correo, @mal.com");
    expect(r.valid).toEqual(["ok@test.dev"]);
    expect(r.invalid).toEqual(["no-es-correo", "@mal.com"]);
  });
  it("texto vacío no produce destinatarios", () => {
    expect(parseEmails("  ,; ")).toEqual({ valid: [], invalid: [] });
  });
});
