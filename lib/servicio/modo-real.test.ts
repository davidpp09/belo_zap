import { describe, expect, it } from "vitest";
import type { ResultadoCobro } from "@/lib/contrato";
import { crearConexionBeloRemota, MENSAJE_SIN_OPERAR } from "@/lib/mcp/belo/remoto";
import { almacenMemoria } from "@/lib/persistencia/almacen";
import { AVISO_FALLO, AVISO_SIN_SESION } from "./modo";
import { ServicioBeloZap } from "./servicio";

type Escenario = "sin_modo_real" | "sin_sesion" | "conectado" | "belo_caido";

const RESPUESTAS: Record<string, unknown> = {
  belo_get_balances: {
    balances: [{ currency: "USDC", amount: "12.34" }, { currency: "COLt", amount: "50000" }],
    yield: { rate: "0" },
    earned: { total: "0", today: "0", month: "0" },
    updatedAt: "2026-11-28T12:00:00Z",
  },
  belo_list_transactions: {
    transactions: [{
      id: "tx_real_1", type: "deposit", status: "success", currency: "USDC",
      amount: "10.00", createdAt: "2026-11-27T10:00:00Z", metadata: {},
    }],
    pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
  },
  belo_preview_swap: {
    id: "q_real", status: "pending", pairCode: "USDC/COLt", type: "SELL",
    price: "4100.000000000000000000", baseAmount: "4100", quoteAmount: "1.00",
    expiresAt: "2026-11-28T12:00:30Z",
  },
};

function servidorFalso(escenario: Escenario) {
  const herramientasPedidas: string[] = [];
  const fetchFalso = async (url: string, init?: RequestInit): Promise<Response> => {
    if (escenario === "sin_modo_real") return Response.json({ error: "No encontrado" }, { status: 404 });
    if (url === "/api/belo/estado") {
      return Response.json({ activo: true, conectado: escenario !== "sin_sesion" });
    }
    const { nombre } = JSON.parse(String(init?.body)) as { nombre: string };
    herramientasPedidas.push(nombre);
    if (escenario === "belo_caido") return Response.json({ error: "No pudimos conectar con Belo" }, { status: 502 });
    return Response.json({ resultado: RESPUESTAS[nombre] });
  };
  return { fetchFalso, herramientasPedidas };
}

function crear(escenario: Escenario) {
  const servidor = servidorFalso(escenario);
  const servicio = new ServicioBeloZap({
    almacen: almacenMemoria(),
    dormir: async () => {},
    beloReal: crearConexionBeloRemota(servidor.fetchFalso),
  });
  return { servicio, herramientasPedidas: servidor.herramientasPedidas };
}

function propuestaDe(r: ResultadoCobro) {
  if (r.tipo !== "propuesta") throw new Error(r.tipo);
  return r.propuesta;
}

describe("modo real (solo local)", () => {
  it("sin BELO_MODO_REAL es simulado, sin aviso, con los saldos de data/", async () => {
    const { servicio } = crear("sin_modo_real");
    expect(await servicio.obtenerModo()).toEqual({ modo: "simulado" });
    expect((await servicio.obtenerSaldos()).saldos[0]).toEqual({ moneda: "USDC", disponible: 51404 });
  });

  it("activo pero sin sesión: simulado, con el aviso y el link para conectar", async () => {
    const { servicio } = crear("sin_sesion");
    expect(await servicio.obtenerModo()).toEqual({
      modo: "simulado",
      aviso: AVISO_SIN_SESION,
      urlConectar: "/api/belo/login",
    });
  });

  it("conectado: lee saldos y movimientos de la cuenta real", async () => {
    const { servicio } = crear("conectado");
    expect(await servicio.obtenerModo()).toEqual({ modo: "real" });

    const saldos = await servicio.obtenerSaldos();
    expect(saldos.saldos).toEqual([
      { moneda: "USDC", disponible: 1234 },
      { moneda: "COLt", disponible: 50000 },
    ]);
    expect(saldos.tasaUsdColt).toBe(4100);

    const movimientos = await servicio.obtenerMovimientos(5);
    expect(movimientos.map((m) => [m.id, m.contraparte])).toEqual([["tx_real_1", "Depósito"]]);
  });

  it("conectado: el cobro sigue simulado, pero la cotización usa el precio real", async () => {
    const { servicio } = crear("conectado");
    const propuesta = propuestaDe(await servicio.simularCobro(300000));
    expect(propuesta.tasaUsdColt).toBe(4100);
    expect(propuesta.convertirEnColt).toBe(1200 * 4100);
  });

  it("conectado: aprobar y aprobar un envío nunca se ejecutan", async () => {
    const { servicio, herramientasPedidas } = crear("conectado");
    const propuesta = propuestaDe(await servicio.simularCobro(300000));
    await expect(servicio.aprobar(propuesta.id, propuesta.llaveIdempotencia)).rejects.toThrow(MENSAJE_SIN_OPERAR);

    const revision = await servicio.revisarEnvio("Mándale 300 a mi mamá");
    await expect(servicio.aprobarEnvio(revision.id, revision.llaveIdempotencia)).rejects.toThrow(MENSAJE_SIN_OPERAR);

    expect((await servicio.obtenerPropuesta(propuesta.id))?.estado).toBe("pendiente");
    expect(herramientasPedidas.filter((h) => !h.startsWith("belo_get") && !h.startsWith("belo_list") && !h.startsWith("belo_preview"))).toEqual([]);
  });

  it("si Belo falla, sigue con el simulador, lo avisa y deja aprobar en simulado", async () => {
    const { servicio } = crear("belo_caido");
    expect((await servicio.obtenerSaldos()).saldos[0]).toEqual({ moneda: "USDC", disponible: 51404 });
    expect(await servicio.obtenerModo()).toEqual({ modo: "simulado", aviso: AVISO_FALLO });

    const propuesta = propuestaDe(await servicio.simularCobro(300000));
    const aprobada = await servicio.aprobar(propuesta.id, propuesta.llaveIdempotencia);
    expect(aprobada.estado).toBe("esperando_aprobacion");
  });
});
