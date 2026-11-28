// La moneda de cada saldo y movimiento sale de Belo tal cual: nunca se asume USD (cuenta real con MEXt, 28 nov 2026).
import { describe, expect, it } from "vitest";
import { AdaptadorBelo } from "./adaptador";
import { BeloSimulado } from "./belo/simulado";
import type { TransaccionBelo } from "./belo/tipos";

const tx = (currency: string, amount: string, type: TransaccionBelo["type"] = "deposit"): TransaccionBelo => ({
  id: `tx_${currency}`, type, status: "success", currency, amount, createdAt: `2026-11-28T14:59:26.349Z`,
  metadata: { addressType: "USER" },
});

function adaptadorCon(transacciones: TransaccionBelo[], balances: { currency: string; amount: string }[]) {
  const cliente = Object.assign(Object.create(new BeloSimulado()), {
    belo_list_contacts: async () => ({ contacts: [] }),
    belo_list_transactions: async () => ({ transactions: transacciones, pagination: { page: 1, limit: 50, total: transacciones.length, totalPages: 1 } }),
    belo_get_balances: async () => ({ balances, yield: { rate: "0" }, earned: { total: "0", today: "0", month: "0" }, updatedAt: "2026-11-28T15:00:00Z" }),
  });
  return new AdaptadorBelo(cliente);
}

describe("AdaptadorBelo: moneda real de cada movimiento", () => {
  it("un depósito en MEXt queda en MEXt (centésimos), no en USD", async () => {
    const [m] = await adaptadorCon([tx("MEXt", "100.000000000000000000")], []).movimientos();
    expect(m).toMatchObject({ tipo: "cobro", moneda: "MEXt", monto: 10000, fecha: "2026-11-28T14:59:26.349Z" });
  });

  it("USDC sigue en centavos y COLt en unidades enteras, como dice el contrato", async () => {
    const movs = await adaptadorCon([tx("USDC", "25.50"), tx("COLt", "4800000.40")], []).movimientos();
    expect(movs.find((m) => m.moneda === "USDC")?.monto).toBe(2550);
    expect(movs.find((m) => m.moneda === "COLt")?.monto).toBe(4_800_000);
  });

  it("una moneda que la demo no sabe mostrar con exactitud (BTC) no se cuela como USD", async () => {
    const movs = await adaptadorCon([tx("BTC", "0.00012345"), tx("MEXt", "20")], []).movimientos();
    expect(movs.map((m) => m.moneda)).toEqual(["MEXt"]);
  });
});

describe("AdaptadorBelo: saldos por moneda real", () => {
  it("incluye MEXt con su saldo, además de USDC y COLt", async () => {
    const s = await adaptadorCon([], [
      { currency: "USDC", amount: "0.00" }, { currency: "COLt", amount: "0.00" }, { currency: "MEXt", amount: "100.00" },
    ]).saldos();
    expect(s.saldos).toEqual([
      { moneda: "USDC", disponible: 0 }, { moneda: "COLt", disponible: 0 }, { moneda: "MEXt", disponible: 10000 },
    ]);
  });

  it("las monedas locales en cero, y las que no se muestran (BTC), no aparecen", async () => {
    const s = await adaptadorCon([], [
      { currency: "USDC", amount: "1.00" }, { currency: "ARGt", amount: "0" }, { currency: "BTC", amount: "0.5" },
    ]).saldos();
    expect(s.saldos.map((x) => x.moneda)).toEqual(["USDC", "COLt"]);
  });
});
