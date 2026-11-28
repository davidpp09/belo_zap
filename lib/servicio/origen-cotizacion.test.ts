// La UI muestra si la cotización de la propuesta salió de Belo ("real") o del simulador ("simulada").
// En modo conectado, si Belo responde 422 "sin saldo" al cotizar, la propuesta igual sale, con la simulada.
import { describe, expect, it } from "vitest";
import type { ResultadoCobro } from "@/lib/contrato";
import { crearConexionBeloRemota } from "@/lib/mcp/belo/remoto";
import { almacenMemoria } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

const SALDOS = { balances: [{ currency: "USDC", amount: "0.00" }], yield: { rate: "0" }, earned: { total: "0", today: "0", month: "0" }, updatedAt: "2026-11-28T12:00:00Z" };
const COTIZACION = { id: "q_real", status: "pending", pairCode: "USDC/COLt", type: "SELL", price: "4100.0", baseAmount: "4100", quoteAmount: "1.00", expiresAt: "2026-11-28T12:00:30Z" };
const SIN_SALDO = "Insufficient balance for this operation\nHint: deposit funds\ncode: insufficient_funds";

function crear(preview: "ok" | "sin_saldo" | null) {
  const beloReal = preview === null ? undefined : crearConexionBeloRemota(async (url, init) => {
    if (url === "/api/belo/estado") return Response.json({ activo: true, conectado: true });
    const { nombre } = JSON.parse(String(init?.body)) as { nombre: string };
    if (nombre === "belo_preview_swap") {
      return preview === "ok" ? Response.json({ resultado: COTIZACION }) : Response.json({ error: SIN_SALDO }, { status: 422 });
    }
    return Response.json({ resultado: nombre === "belo_get_balances" ? SALDOS : { transactions: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 1 } } });
  });
  return new ServicioBeloZap({ almacen: almacenMemoria(), dormir: async () => {}, beloReal });
}

const propuestaDe = (r: ResultadoCobro) => {
  if (r.tipo !== "propuesta") throw new Error(r.tipo);
  return r.propuesta;
};

describe("origen de la cotización de la propuesta", () => {
  it("en modo demo es simulada", async () => {
    expect(propuestaDe(await crear(null).simularCobro(300000)).origenCotizacion).toBe("simulada");
  });

  it("conectado y Belo cotiza: real, con el precio de Belo", async () => {
    const p = propuestaDe(await crear("ok").simularCobro(300000));
    expect(p.origenCotizacion).toBe("real");
    expect(p.tasaUsdColt).toBe(4100);
  });

  it("conectado y Belo responde 422 sin saldo: la propuesta sale igual, con la simulada y marcada", async () => {
    const s = crear("sin_saldo");
    const p = propuestaDe(await s.simularCobro(300000));
    expect(p.origenCotizacion).toBe("simulada");
    expect(p.tasaUsdColt).toBe(4000);
    expect(await s.obtenerModo()).toEqual({ modo: "real" }); // un 422 no es una caída de Belo
  });

  it("los saldos también dicen de dónde salió la tasa", async () => {
    expect((await crear("ok").obtenerSaldos()).origenTasa).toBe("real");
    expect((await crear("sin_saldo").obtenerSaldos()).origenTasa).toBe("simulada");
    expect((await crear(null).obtenerSaldos()).origenTasa).toBe("simulada");
  });
});
