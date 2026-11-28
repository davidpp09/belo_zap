import { describe, expect, it } from "vitest";
import type { PropuestaReparto } from "@/lib/contrato";
import { explicarPropuesta } from "./plantillas";

const cobro = { id: "mov_041", fecha: "2026-11-28T14:05:00Z", tipo: "cobro" as const, monto: 300000, moneda: "USDC" as const, contraparte: "Cliente Studio NY" };
const caso1: Pick<PropuestaReparto, "cobro" | "reparto" | "fugaEvitada" | "faltaParaGastos"> = {
  cobro, reparto: { impuestos: 75000, ahorro: 45000, convertir: 120000, libre: 60000, meta: 0 }, fugaEvitada: 2700, faltaParaGastos: 0,
};

describe("explicarPropuesta: hechos, no costos de cambio", () => {
  it("caso 1: dice cuánto sigue en dólares en Belo, en vez de 'pagarías de más'", () => {
    const t = explicarPropuesta(caso1);
    expect(t).toContain("USD 1.800 siguen en dólares en tu cuenta de Belo, listos para cuando los necesites.");
    expect(t).not.toMatch(/de más|pagarías|USD 27/);
  });

  it("si no hay nada que convertir, siguen en dólares los USD 3.000", () => {
    const t = explicarPropuesta({ ...caso1, reparto: { impuestos: 75000, ahorro: 45000, convertir: 0, libre: 180000, meta: 0 }, fugaEvitada: 4500 });
    expect(t).toContain("USD 3.000 siguen en dólares en tu cuenta de Belo");
  });
});
