import { describe, expect, it } from "vitest";
import actividad from "@/data/account.activity.json";
import saldos from "@/data/account.balances.json";
import escenarios from "@/data/escenarios.json";
import reglas from "@/data/reglas.default.json";
import reglasMock from "@/mocks/reglas.json";
import type { Movimiento } from "@/lib/contrato";

const movimientos = actividad.movimientos as Movimiento[];

describe("data/: integridad de los datos simulados", () => {
  it("tiene 40 movimientos con IDs únicos y en orden cronológico", () => {
    expect(movimientos).toHaveLength(40);
    expect(new Set(movimientos.map((m) => m.id)).size).toBe(40);
    const fechas = movimientos.map((m) => Date.parse(m.fecha));
    expect(fechas).toEqual([...fechas].sort((a, b) => a - b));
  });

  it("todos los montos son centavos enteros positivos", () => {
    for (const m of movimientos) {
      expect(Number.isInteger(m.monto)).toBe(true);
      expect(m.monto).toBeGreaterThan(0);
    }
  });

  it("el saldo USDC cuadra con los movimientos y nunca fue negativo", () => {
    let saldo = saldos._simulacion.saldoInicialUsdc;
    for (const m of movimientos) {
      saldo += m.tipo === "cobro" ? m.monto : -m.monto;
      expect(saldo).toBeGreaterThanOrEqual(0);
    }
    const usdc = saldos.saldos.find((s) => s.moneda === "USDC");
    expect(usdc?.disponible).toBe(saldo);
  });

  it("noviembre no tiene conversiones (cubierto = 0 para la demo)", () => {
    const nov = movimientos.filter((m) => m.fecha.startsWith("2026-11") && m.tipo === "conversion");
    expect(nov).toHaveLength(0);
  });

  it("el cobro de la demo es mov_041 y no está repetido en la actividad", () => {
    expect(escenarios.cobroDemo.id).toBe("mov_041");
    expect(movimientos.some((m) => m.id === "mov_041")).toBe(false);
  });

  it("el destino de la estafa no tiene historial y el de mamá sí", () => {
    const destinos = new Set(movimientos.filter((m) => m.tipo === "envio").map((m) => m.contraparte));
    expect(destinos.has(escenarios.pedidoEstafa.destino)).toBe(false);
    expect(destinos.has(escenarios.pedidoLegitimo.destino)).toBe(true);
  });

  it("las reglas por defecto coinciden con el mock de la UI", () => {
    expect(reglas).toEqual(reglasMock);
  });
});
