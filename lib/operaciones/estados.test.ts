import { describe, expect, it } from "vitest";
import type { EstadoOperacion } from "@/lib/contrato";
import { esFinal, puedeTransicionar, transicionar } from "./estados";

const op = (estado: EstadoOperacion) => ({ id: "op_1", estado });

describe("máquina de estados", () => {
  it("sigue el camino feliz creada → pendiente → confirmada", () => {
    const pendiente = transicionar(op("creada"), "pendiente");
    expect(pendiente.estado).toBe("pendiente");
    expect(transicionar(pendiente, "confirmada").estado).toBe("confirmada");
  });

  it("no muta la operación original", () => {
    const original = op("creada");
    transicionar(original, "pendiente");
    expect(original.estado).toBe("creada");
  });

  it("permite las salidas de pendiente: fallida, cancelada y desconocida", () => {
    for (const a of ["fallida", "cancelada", "desconocida"] as const) {
      expect(puedeTransicionar("pendiente", a)).toBe(true);
    }
  });

  it("el escudo bloquea desde creada", () => {
    expect(transicionar(op("creada"), "bloqueada").estado).toBe("bloqueada");
  });

  it("flujo real de Belo: pendiente → esperando_aprobacion → procesando → confirmada", () => {
    const esperando = transicionar(op("pendiente"), "esperando_aprobacion");
    const procesando = transicionar(esperando, "procesando");
    expect(transicionar(procesando, "confirmada").estado).toBe("confirmada");
  });

  it("esperando_aprobacion: vence o se rechaza (cancelada), falla o se corta la red; nunca salta a confirmada", () => {
    for (const a of ["procesando", "cancelada", "fallida", "desconocida"] as const) {
      expect(puedeTransicionar("esperando_aprobacion", a)).toBe(true);
    }
    expect(puedeTransicionar("esperando_aprobacion", "confirmada")).toBe(false);
    expect(esFinal("esperando_aprobacion")).toBe(false);
    expect(esFinal("procesando")).toBe(false);
  });

  it("procesando termina en confirmada o fallida (o desconocida si se corta la red)", () => {
    for (const a of ["confirmada", "fallida", "desconocida"] as const) expect(puedeTransicionar("procesando", a)).toBe(true);
    expect(puedeTransicionar("procesando", "cancelada")).toBe(false);
  });

  it("una desconocida se revalida y puede volver a esperando_aprobacion o procesando", () => {
    expect(puedeTransicionar("desconocida", "esperando_aprobacion")).toBe(true);
    expect(puedeTransicionar("desconocida", "procesando")).toBe(true);
  });

  it("el escudo puede bloquear algo pendiente antes de que se apruebe", () => {
    expect(transicionar(op("pendiente"), "bloqueada").estado).toBe("bloqueada");
  });

  it("desconocida se revalida a confirmada o fallida, nunca a cancelada", () => {
    expect(puedeTransicionar("desconocida", "confirmada")).toBe(true);
    expect(puedeTransicionar("desconocida", "fallida")).toBe(true);
    expect(puedeTransicionar("desconocida", "cancelada")).toBe(false);
  });

  it("rechaza saltos inválidos", () => {
    expect(() => transicionar(op("creada"), "confirmada")).toThrow();
    expect(() => transicionar(op("bloqueada"), "pendiente")).toThrow();
    expect(() => transicionar(op("cancelada"), "confirmada")).toThrow();
  });

  it("los estados finales no tienen salida", () => {
    for (const e of ["confirmada", "fallida", "cancelada", "bloqueada"] as const) {
      expect(esFinal(e)).toBe(true);
    }
    expect(esFinal("pendiente")).toBe(false);
    expect(esFinal("desconocida")).toBe(false);
  });
});
