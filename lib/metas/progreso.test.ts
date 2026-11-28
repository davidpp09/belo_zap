import { describe, expect, it } from "vitest";
import { estadoDeMeta } from "./progreso";

const base = { monto: 80000, creada: "2026-11-28T10:00:00Z", fechaLimite: "2027-06-30" };

describe("estadoDeMeta", () => {
  it("recién creada, sin apartar: a tiempo", () => {
    expect(estadoDeMeta({ ...base, apartado: 0, hoy: "2026-11-28" })).toBe("a_tiempo");
  });

  it("a mitad del plazo con menos de la mitad apartada: atrasada", () => {
    expect(estadoDeMeta({ ...base, apartado: 30000, hoy: "2027-03-15" })).toBe("atrasada");
  });

  it("a mitad del plazo con la mitad o más: a tiempo", () => {
    expect(estadoDeMeta({ ...base, apartado: 45000, hoy: "2027-03-15" })).toBe("a_tiempo");
  });

  it("con el monto completo: cumplida, aunque la fecha haya pasado", () => {
    expect(estadoDeMeta({ ...base, apartado: 80000, hoy: "2027-08-01" })).toBe("cumplida");
  });
});
