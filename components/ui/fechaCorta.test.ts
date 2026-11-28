import { describe, expect, it } from "vitest";
import { fechaCorta } from "./fechaCorta";

describe("fechaCorta", () => {
  it("muestra día y mes abreviado, sin 'de' ni punto", () => {
    expect(fechaCorta("2026-11-26T18:00:00Z")).toBe("26 nov");
  });

  it("usa la fecha UTC del movimiento, no la hora local", () => {
    expect(fechaCorta("2026-12-01T02:00:00Z")).toBe("1 dic");
  });
});
