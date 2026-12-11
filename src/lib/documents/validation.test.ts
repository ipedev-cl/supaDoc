import { describe, expect, it } from "vitest";
import { parseTags, sanitizeFileName, uploadMetaSchema } from "./validation";

const base = {
  title: " Receta ",
  docType: "receta",
  fileName: "receta.pdf",
  mimeType: "application/pdf",
  sizeBytes: 2 * 1024 * 1024,
};

describe("uploadMetaSchema", () => {
  it("acepta una carga válida y recorta el título", () => {
    expect(uploadMetaSchema.parse(base).title).toBe("Receta");
  });
  it("las fechas vacías cuentan como ausentes (expiración opcional)", () => {
    const r = uploadMetaSchema.parse({ ...base, expiresAt: "", issuedAt: "" });
    expect(r.expiresAt).toBeUndefined();
    expect(r.issuedAt).toBeUndefined();
  });
  it("rechaza tipos y tamaños no permitidos", () => {
    expect(uploadMetaSchema.safeParse({ ...base, mimeType: "application/x-msdownload" }).success).toBe(false);
    expect(uploadMetaSchema.safeParse({ ...base, sizeBytes: 51 * 1024 * 1024 }).success).toBe(false);
    expect(uploadMetaSchema.safeParse({ ...base, sizeBytes: 0 }).success).toBe(false);
  });
  it("rechaza fechas con formato inválido y tipos de documento desconocidos", () => {
    expect(uploadMetaSchema.safeParse({ ...base, expiresAt: "10/12/2026" }).success).toBe(false);
    expect(uploadMetaSchema.safeParse({ ...base, docType: "otra-cosa" }).success).toBe(false);
  });
});

describe("días de aviso", () => {
  it("es opcional y se limita entre 0 y 365", () => {
    expect(uploadMetaSchema.parse({ ...base, reminderDays: 15 }).reminderDays).toBe(15);
    expect(uploadMetaSchema.parse(base).reminderDays).toBeUndefined();
    expect(uploadMetaSchema.safeParse({ ...base, reminderDays: -1 }).success).toBe(false);
    expect(uploadMetaSchema.safeParse({ ...base, reminderDays: 400 }).success).toBe(false);
  });
});

describe("parseTags", () => {
  it("normaliza, deduplica y limita", () => {
    expect(parseTags("Familia, familia , Salud,,")).toEqual(["familia", "salud"]);
    expect(parseTags(undefined)).toEqual([]);
    expect(parseTags(Array.from({ length: 20 }, (_, i) => `t${i}`).join(","))).toHaveLength(10);
  });
});

describe("sanitizeFileName", () => {
  it("elimina caracteres peligrosos y tildes", () => {
    expect(sanitizeFileName("Certificado Médico (1).PDF")).toBe("Certificado-Medico-1.pdf");
    expect(sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFileName("###.png")).toBe("archivo.png");
  });
});
