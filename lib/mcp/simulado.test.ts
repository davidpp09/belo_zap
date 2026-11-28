import { describe, expect, it } from "vitest";
import { ErrorConexion } from "@/lib/operaciones/reintentos";
import { McpSimulado } from "./simulado";

const usdc = async (mcp: McpSimulado) =>
  (await mcp.accountBalances()).saldos.find((s) => s.moneda === "USDC")?.disponible;

describe("McpSimulado: lecturas", () => {
  it("account.activity devuelve los 40 movimientos de data/ como copia", async () => {
    const mcp = new McpSimulado();
    const movs = await mcp.accountActivity();
    expect(movs).toHaveLength(40);
    movs.pop();
    expect(await mcp.accountActivity()).toHaveLength(40);
  });

  it("account.balances y exchange.fx salen de data/", async () => {
    const mcp = new McpSimulado();
    expect(await usdc(mcp)).toBe(51404);
    expect((await mcp.exchangeFx("USDC/COLt")).tasa).toBe(4000);
  });

  it("registra cada herramienta llamada", async () => {
    const mcp = new McpSimulado();
    await mcp.accountActivity();
    await mcp.exchangeFx("USDC/COLt");
    expect(mcp.llamadas).toEqual(["account.activity", "exchange.fx"]);
  });
});

describe("McpSimulado: cobro entrante y conversión", () => {
  it("un cobro simulado entra como mov_041 y suma al saldo", async () => {
    const mcp = new McpSimulado();
    const cobro = mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    expect(cobro).toMatchObject({ id: "mov_041", tipo: "cobro", monto: 300000, moneda: "USDC" });
    expect(cobro.fecha >= "2026-11-28").toBe(true);
    expect(await usdc(mcp)).toBe(51404 + 300000);
  });

  it("ramp.fiat_crypto convierte, deja el movimiento y descuenta el saldo", async () => {
    const mcp = new McpSimulado();
    mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    const r = await mcp.rampFiatCrypto({ llaveIdempotencia: "k1", montoUsd: 120000 });
    expect(r.recibidoColt).toBe(4_800_000);
    const movs = await mcp.accountActivity();
    expect(movs.at(-1)).toMatchObject({ tipo: "conversion", monto: 120000, id: r.movimientoId });
    expect(await usdc(mcp)).toBe(51404 + 300000 - 120000);
  });

  it("ramp.fiat_crypto con la misma llave no convierte dos veces", async () => {
    const mcp = new McpSimulado();
    mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    const a = await mcp.rampFiatCrypto({ llaveIdempotencia: "k1", montoUsd: 120000 });
    const b = await mcp.rampFiatCrypto({ llaveIdempotencia: "k1", montoUsd: 120000 });
    expect(b).toEqual(a);
    expect((await mcp.accountActivity()).filter((m) => m.tipo === "conversion")).toHaveLength(4);
  });

  it("rechaza convertir más que el saldo (error de negocio, no de conexión)", async () => {
    const mcp = new McpSimulado();
    const p = mcp.rampFiatCrypto({ llaveIdempotencia: "k", montoUsd: 99_999_999 });
    await expect(p).rejects.toThrow(/saldo/i);
    await expect(p).rejects.not.toBeInstanceOf(ErrorConexion);
  });
});

describe("McpSimulado: fallas inyectadas", () => {
  it("una falla 'antes' corta sin ejecutar", async () => {
    const mcp = new McpSimulado();
    mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    mcp.inyectarFallas(["antes"]);
    await expect(mcp.rampFiatCrypto({ llaveIdempotencia: "k", montoUsd: 1000 })).rejects.toBeInstanceOf(ErrorConexion);
    expect(await usdc(mcp)).toBe(51404 + 300000);
  });

  it("una falla 'después' ejecuta pero pierde la respuesta; el reintento no duplica", async () => {
    const mcp = new McpSimulado();
    mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    mcp.inyectarFallas(["despues"]);
    await expect(mcp.rampFiatCrypto({ llaveIdempotencia: "k", montoUsd: 1000 })).rejects.toBeInstanceOf(ErrorConexion);
    await mcp.rampFiatCrypto({ llaveIdempotencia: "k", montoUsd: 1000 });
    expect(await usdc(mcp)).toBe(51404 + 300000 - 1000);
  });
});

describe("McpSimulado: tarjeta y persistencia", () => {
  it("card.manage congela la tarjeta", async () => {
    const mcp = new McpSimulado();
    expect((await mcp.cardManage("estado")).estado).toBe("activa");
    expect((await mcp.cardManage("congelar")).estado).toBe("congelada");
  });

  it("transaction.approve registra la aprobación con su llave", async () => {
    const mcp = new McpSimulado();
    expect(await mcp.transactionApprove({ llaveIdempotencia: "k", operacionId: "prop_001" })).toEqual({ aprobada: true });
    expect(mcp.llamadas).toContain("transaction.approve");
  });

  it("exporta y restaura su estado", async () => {
    const mcp = new McpSimulado();
    mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    await mcp.rampFiatCrypto({ llaveIdempotencia: "k1", montoUsd: 120000 });
    await mcp.cardManage("congelar");
    const copia = new McpSimulado(mcp.exportar());
    expect(await copia.accountActivity()).toEqual(await mcp.accountActivity());
    expect((await copia.cardManage("estado")).estado).toBe("congelada");
    const repetida = await copia.rampFiatCrypto({ llaveIdempotencia: "k1", montoUsd: 120000 });
    expect(repetida.movimientoId).toBe("mov_042");
  });
});
