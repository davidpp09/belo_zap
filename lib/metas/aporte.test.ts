import { describe, expect, it } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import type { PatronesFlujo, Reglas } from "@/lib/contrato";
import { calcularAporte } from "./aporte";

const reglas: Reglas = reglasDefault;
const patrones: PatronesFlujo = {
  desde: "2026-08-28", hasta: "2026-11-26", dias: 90, ingresoMensual: 328333, gastoMensual: 61199,
  cobrosPorMes: 1.7, historialCorto: false, evidencia: [],
};

describe("calcularAporte: Viaje a Brasil · USD 800 para el 30 jun 2027", () => {
  const a = calcularAporte({ falta: 80000, hoy: "2026-11-28", fechaLimite: "2027-06-30", patrones, reglas });

  it("214 días → 12 cobros esperados (1,7 al mes)", () => {
    expect(a.diasRestantes).toBe(214);
    expect(a.cobrosEsperados).toBe(12);
  });

  it("aporte por cobro: USD 800 / 12 → USD 66,67 (hacia arriba, para no quedar corto)", () => {
    expect(a.aportePorCobro).toBe(6667);
  });

  it("capacidad: 3.283,33 − 25 % − 15 % − gastos fijos 1.200 − gasto 611,99 = USD 158,02 al mes → alcanzable", () => {
    expect(a.capacidadMensual).toBe(15802);
    expect(a.alcanzable).toBe(true);
  });
});

describe("calcularAporte: casos borde", () => {
  it("si con el promedio no alcanza, lo dice (no promete)", () => {
    const a = calcularAporte({ falta: 500000, hoy: "2026-11-28", fechaLimite: "2027-01-28", patrones, reglas });
    expect(a.alcanzable).toBe(false);
  });

  it("historial corto: reparte lo que falta por meses, un cobro al mes, y no afirma que alcance", () => {
    const a = calcularAporte({ falta: 80000, hoy: "2026-11-28", fechaLimite: "2027-02-28", patrones: { ...patrones, historialCorto: true }, reglas });
    expect(a).toMatchObject({ cobrosEsperados: 4, aportePorCobro: 20000, alcanzable: false });
  });

  it("con la fecha vencida, pide todo lo que falta en el próximo cobro", () => {
    const a = calcularAporte({ falta: 30000, hoy: "2027-07-01", fechaLimite: "2027-06-30", patrones, reglas });
    expect(a).toMatchObject({ diasRestantes: 0, cobrosEsperados: 1, aportePorCobro: 30000, alcanzable: false });
  });

  it("sin nada que falte, no pide aporte", () => {
    expect(calcularAporte({ falta: 0, hoy: "2026-11-28", fechaLimite: "2027-06-30", patrones, reglas }).aportePorCobro).toBe(0);
  });
});

describe("calcularAporte con el plan fijado al crear la meta", () => {
  const plan = { cobrosPorMes: 1.7, historialCorto: false, cobrosPlaneados: 12, cobrosHechos: 0 };

  it("los cobros esperados salen del plan, no de los patrones de hoy (que cambian con cada cobro)", () => {
    const a = calcularAporte({ falta: 80000, hoy: "2026-11-28", fechaLimite: "2027-06-30", patrones: { ...patrones, cobrosPorMes: 2 }, reglas, plan });
    expect(a).toMatchObject({ cobrosEsperados: 12, aportePorCobro: 6667 });
  });

  it("cada cobro ya aportado descuenta uno de los planeados", () => {
    const a = calcularAporte({ falta: 73333, hoy: "2026-11-28", fechaLimite: "2027-06-30", patrones, reglas, plan: { ...plan, cobrosHechos: 1 } });
    expect(a).toMatchObject({ cobrosEsperados: 11, aportePorCobro: 6667 });
  });

  it("si pasa el tiempo y quedan menos cobros por el calendario, manda el calendario", () => {
    const a = calcularAporte({ falta: 40000, hoy: "2027-05-31", fechaLimite: "2027-06-30", patrones, reglas, plan: { ...plan, cobrosHechos: 6 } });
    expect(a.cobrosEsperados).toBe(1); // 30 días × 1,7 al mes = 1 cobro
    expect(a.aportePorCobro).toBe(40000);
  });

  it("con todos los cobros del plan usados y aún faltando, pide lo que falta en el próximo", () => {
    const a = calcularAporte({ falta: 5000, hoy: "2026-12-28", fechaLimite: "2027-06-30", patrones, reglas, plan: { ...plan, cobrosHechos: 12 } });
    expect(a).toMatchObject({ cobrosEsperados: 1, aportePorCobro: 5000 });
  });
});

describe("calcularAporte: alcanzable se mide por cobro", () => {
  it("meta corta (USD 50 en 3 días): el aporte cabe en un cobro, así que alcanza", () => {
    const a = calcularAporte({ falta: 5000, hoy: "2026-11-28", fechaLimite: "2026-12-01", patrones, reglas });
    expect(a).toMatchObject({ cobrosEsperados: 1, aportePorCobro: 5000, alcanzable: true });
  });

  it("si el aporte por cobro supera lo que queda en un cobro promedio, no alcanza", () => {
    // 158,02 al mes / 1,7 cobros ≈ 92,95 por cobro; USD 100 en un cobro no cabe
    const a = calcularAporte({ falta: 10000, hoy: "2026-11-28", fechaLimite: "2026-12-01", patrones, reglas });
    expect(a.alcanzable).toBe(false);
  });
});

