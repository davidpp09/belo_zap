import { describe, expect, it } from "vitest";
import actividad from "@/data/account.activity.json";
import type { Movimiento } from "@/lib/contrato";
import { calcularPatrones } from "./patrones";

const historial = actividad.movimientos as Movimiento[];
const mov = (id: string, fecha: string, tipo: Movimiento["tipo"], monto: number, moneda: Movimiento["moneda"] = "USDC"): Movimiento =>
  ({ id, fecha, tipo, monto, moneda, contraparte: "x" });

describe("calcularPatrones con el historial simulado (90 días)", () => {
  const p = calcularPatrones(historial, "2026-11-28");

  it("usa los 90 días hasta el movimiento más nuevo", () => {
    expect(p).toMatchObject({ desde: "2026-08-28", hasta: "2026-11-26", dias: 90, historialCorto: false });
  });

  it("ingreso: USD 9.850 en 90 días → USD 3.283,33 al mes (redondeo al centavo)", () => {
    expect(p.ingresoMensual).toBe(328333);
  });

  it("gasto: solo envíos y tarjeta (USD 1.835,96), sin conversiones → USD 611,99 al mes", () => {
    expect(p.gastoMensual).toBe(61199);
  });

  it("5 cobros en 90 días → 1,7 cobros al mes", () => {
    expect(p.cobrosPorMes).toBe(1.7);
  });

  it("la evidencia son los IDs de cobros, envíos y pagos con tarjeta usados", () => {
    const usados = historial.filter((m) => m.tipo !== "conversion").map((m) => m.id).sort();
    expect([...p.evidencia].sort()).toEqual(usados);
  });
});

describe("calcularPatrones: casos borde", () => {
  it("sin movimientos: todo en 0 y historial corto", () => {
    expect(calcularPatrones([], "2026-11-28")).toEqual({
      desde: "2026-11-28", hasta: "2026-11-28", dias: 0, ingresoMensual: 0, gastoMensual: 0,
      cobrosPorMes: 0, historialCorto: true, evidencia: [],
    });
  });

  it("menos de 60 días es historial corto", () => {
    const p = calcularPatrones([mov("a", "2026-11-01T10:00:00Z", "cobro", 100000), mov("b", "2026-11-28T10:00:00Z", "cobro", 100000)], "2026-11-28");
    expect(p).toMatchObject({ dias: 27, historialCorto: true });
  });

  it("los movimientos en otras monedas (MEXt) no se suman a los dólares", () => {
    const p = calcularPatrones([mov("m", "2026-11-28T10:00:00Z", "cobro", 10000, "MEXt")], "2026-11-28");
    expect(p.ingresoMensual).toBe(0);
    expect(p.evidencia).toEqual([]);
  });

  it("deja fuera lo anterior a la ventana de 90 días", () => {
    const p = calcularPatrones([mov("viejo", "2026-01-01T10:00:00Z", "cobro", 999900), mov("a", "2026-09-01T10:00:00Z", "cobro", 30000), mov("b", "2026-11-30T10:00:00Z", "envio", 9000)], "2026-12-01");
    expect(p).toMatchObject({ desde: "2026-09-01", dias: 90, ingresoMensual: 10000, gastoMensual: 3000 });
    expect(p.evidencia).not.toContain("viejo");
  });
});
