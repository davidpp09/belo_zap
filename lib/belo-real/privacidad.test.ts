import { describe, expect, it } from "vitest";
import { limpiarRespuesta } from "./privacidad";

const transaccion = {
  id: "tx_1",
  type: "transfer",
  status: "success",
  currency: "USDC",
  amount: "25.00",
  createdAt: "2026-11-20T10:00:00Z",
  metadata: {
    counterparty: "Nombre Real De Alguien",
    address: "persona@correo.com",
    addressType: "EMAIL",
    rail: "belotag",
    note: "texto libre del usuario",
  },
  receipt: { url: "https://recibo" },
};

describe("limpiarRespuesta", () => {
  it("quita nombres, notas y recibos, y enmascara la dirección", () => {
    const limpia = limpiarRespuesta("belo_list_transactions", {
      transactions: [transaccion],
      pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
    }) as { transactions: Record<string, unknown>[] };

    const tx = limpia.transactions[0];
    expect(JSON.stringify(tx)).not.toContain("Nombre Real");
    expect(JSON.stringify(tx)).not.toContain("persona@correo.com");
    expect(JSON.stringify(tx)).not.toContain("texto libre");
    expect(tx).not.toHaveProperty("receipt");
    expect(tx.metadata).toEqual({ address: "****.com", addressType: "EMAIL", rail: "belotag" });
  });

  it("no deja pasar rendimientos de los saldos", () => {
    const limpia = limpiarRespuesta("belo_get_balances", {
      balances: [{ currency: "USDC", amount: "12.50", extra: "x" }],
      yield: { rate: "0.05" },
      earned: { total: "3", today: "0.1", month: "1" },
      updatedAt: "2026-11-28T10:00:00Z",
    });

    expect(limpia).toEqual({
      balances: [{ currency: "USDC", amount: "12.50" }],
      yield: { rate: "0" },
      earned: { total: "0", today: "0", month: "0" },
      updatedAt: "2026-11-28T10:00:00Z",
    });
  });

  it("deja las cotizaciones como vienen", () => {
    const cotizacion = { id: "q", price: "4000", baseAmount: "4000", quoteAmount: "1" };
    expect(limpiarRespuesta("belo_preview_swap", cotizacion)).toBe(cotizacion);
  });
});
