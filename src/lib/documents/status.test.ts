import { describe, expect, it } from "vitest";
import { daysUntil, getExpiryStatus, todayIso } from "./status";

const today = "2026-12-11";

describe("getExpiryStatus", () => {
  it("sin fecha = sin vencimiento", () => {
    expect(getExpiryStatus(null, 30, today)).toBe("sin_vencimiento");
    expect(getExpiryStatus(undefined, null, today)).toBe("sin_vencimiento");
  });
  it("fecha pasada = vencido; el mismo día aún no vence", () => {
    expect(getExpiryStatus("2026-12-10", 30, today)).toBe("vencido");
    expect(getExpiryStatus("2026-12-11", 30, today)).toBe("por_vencer");
  });
  it("dentro de la ventana = por vencer; fuera = vigente (bordes inclusive)", () => {
    expect(getExpiryStatus("2026-12-21", 30, today)).toBe("por_vencer"); // 10 días
    expect(getExpiryStatus("2027-01-10", 30, today)).toBe("por_vencer"); // 30 días
    expect(getExpiryStatus("2027-01-11", 30, today)).toBe("vigente"); // 31 días
  });
  it("usa 30 días por defecto y respeta ventanas personalizadas (0 = solo el día)", () => {
    expect(getExpiryStatus("2027-01-10", null, today)).toBe("por_vencer");
    expect(getExpiryStatus("2026-12-12", 0, today)).toBe("vigente");
    expect(getExpiryStatus("2026-12-11", 0, today)).toBe("por_vencer");
  });
});

describe("daysUntil / todayIso", () => {
  it("calcula diferencias de días, también cruzando año", () => {
    expect(daysUntil("2027-01-01", "2026-12-31")).toBe(1);
    expect(daysUntil("2026-12-01", "2026-12-11")).toBe(-10);
  });
  it("formatea la fecha ISO", () => {
    expect(todayIso(new Date("2026-12-11T15:00:00Z"))).toBe("2026-12-11");
  });
});
