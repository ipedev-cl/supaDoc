import { describe, expect, it } from "vitest";
import { atLeast, grantablePermissions } from "./permissions";

describe("atLeast", () => {
  it("compara niveles y trata null como sin permiso", () => {
    expect(atLeast("edit", "download")).toBe(true);
    expect(atLeast("view", "download")).toBe(false);
    expect(atLeast("admin", "admin")).toBe(true);
    expect(atLeast(null, "view")).toBe(false);
  });
});

describe("grantablePermissions", () => {
  it("solo hasta el propio nivel", () => {
    expect(grantablePermissions("view")).toEqual(["view"]);
    expect(grantablePermissions("share")).toEqual(["view", "download", "edit", "share"]);
    expect(grantablePermissions("admin")).toHaveLength(5);
    expect(grantablePermissions(null)).toEqual([]);
  });
});
