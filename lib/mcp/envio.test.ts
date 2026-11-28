import { describe, expect, it } from "vitest";
import { ErrorConexion } from "@/lib/operaciones/reintentos";
import { McpSimulado } from "./simulado";

const MAMA = "Mamá (belotag $marthab)";
const usdc = async (mcp: McpSimulado) => (await mcp.accountBalances()).saldos.find((s) => s.moneda === "USDC")?.disponible;

describe("McpSimulado: transfer.send (envío simulado)", () => {
  it("deja un movimiento de envío y descuenta el saldo", async () => {
    const mcp = new McpSimulado();
    const r = await mcp.transferSend({ llaveIdempotencia: "k1", monto: 30000, destino: MAMA });
    const ultimo = (await mcp.accountActivity()).at(-1);
    expect(ultimo).toMatchObject({ id: r.movimientoId, tipo: "envio", monto: 30000, moneda: "USDC", contraparte: MAMA, canal: "belotag" });
    expect(await usdc(mcp)).toBe(51404 - 30000);
    expect(mcp.llamadas).toContain("transfer.send");
  });

  it("a una cuenta que no es belotag usa el canal transferencia", async () => {
    const mcp = new McpSimulado();
    await mcp.transferSend({ llaveIdempotencia: "k", monto: 1000, destino: "Cuenta nueva ****8812" });
    expect((await mcp.accountActivity()).at(-1)?.canal).toBe("transferencia");
  });

  it("con la misma llave no envía dos veces", async () => {
    const mcp = new McpSimulado();
    const a = await mcp.transferSend({ llaveIdempotencia: "k1", monto: 30000, destino: MAMA });
    const b = await mcp.transferSend({ llaveIdempotencia: "k1", monto: 30000, destino: MAMA });
    expect(b).toEqual(a);
    expect(await usdc(mcp)).toBe(51404 - 30000);
  });

  it("rechaza enviar más que el saldo (error de negocio)", async () => {
    const mcp = new McpSimulado();
    const p = mcp.transferSend({ llaveIdempotencia: "k", monto: 999_999_99, destino: MAMA });
    await expect(p).rejects.toThrow(/saldo/i);
    await expect(p).rejects.not.toBeInstanceOf(ErrorConexion);
  });

  it("una falla 'después' envía pero pierde la respuesta; el reintento no duplica", async () => {
    const mcp = new McpSimulado();
    mcp.inyectarFallas(["despues"]);
    await expect(mcp.transferSend({ llaveIdempotencia: "k", monto: 1000, destino: MAMA })).rejects.toBeInstanceOf(ErrorConexion);
    await mcp.transferSend({ llaveIdempotencia: "k", monto: 1000, destino: MAMA });
    expect(await usdc(mcp)).toBe(51404 - 1000);
  });

  it("el envío sobrevive a exportar y restaurar", async () => {
    const mcp = new McpSimulado();
    await mcp.transferSend({ llaveIdempotencia: "k1", monto: 30000, destino: MAMA });
    const copia = new McpSimulado(mcp.exportar());
    await copia.transferSend({ llaveIdempotencia: "k1", monto: 30000, destino: MAMA });
    expect(await usdc(copia)).toBe(51404 - 30000);
  });
});
