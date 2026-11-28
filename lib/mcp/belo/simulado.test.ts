// BeloSimulado imita las herramientas y el flujo del MCP real de Belo (docs/mcp-real.md).
import { describe, expect, it } from "vitest";
import { ErrorConexion } from "@/lib/operaciones/reintentos";
import { BeloSimulado } from "./simulado";

const MIN = 60_000;
function crear() {
  let ahora = Date.parse("2026-11-28T15:00:00Z");
  const belo = new BeloSimulado(undefined, { ahora: () => ahora, generarCodigo: () => "482913" });
  return { belo, avanzar: (ms: number) => { ahora += ms; } };
}
const saldo = async (b: BeloSimulado, moneda: string) =>
  (await b.belo_get_balances()).balances.find((x) => x.currency === moneda)?.amount;

describe("lectura", () => {
  it("belo_get_balances devuelve los montos como texto con decimales", async () => {
    const { belo } = crear();
    expect(await saldo(belo, "USDC")).toBe("514.04");
    expect(await saldo(belo, "COLt")).toBe("412000.00");
    expect(belo.llamadas).toEqual(["belo_get_balances", "belo_get_balances"]);
  });

  it("belo_list_transactions: del más reciente al más antiguo, con paginación y filtro por tipo", async () => {
    const { belo } = crear();
    const p1 = await belo.belo_list_transactions({ limit: 10, page: 1 });
    expect(p1.transactions).toHaveLength(10);
    expect(p1.pagination).toEqual({ page: 1, limit: 10, total: 40, totalPages: 4 });
    expect(p1.transactions[0]).toMatchObject({ id: "mov_040", type: "transfer", status: "success", currency: "USDC", amount: "100.00" });
    expect(p1.transactions[0].metadata).toMatchObject({ addressType: "BELOTAG", address: "marthab" });
    const transfers = await belo.belo_list_transactions({ type: "transfer", limit: 50 });
    expect(transfers.transactions).toHaveLength(7);
    const swap = (await belo.belo_list_transactions({ type: "swap", limit: 1 })).transactions[0];
    expect(swap.metadata).toMatchObject({ pairCode: "USDC/COLt" });
  });

  it("belo_list_contacts devuelve contactos con dirección y addressType, y filtra", async () => {
    const { belo } = crear();
    const todos = (await belo.belo_list_contacts({})).contacts;
    expect(todos).toHaveLength(3);
    expect(todos[0]).toMatchObject({ name: "Mamá", addresses: [{ addressType: "BELOTAG", address: "marthab" }] });
    expect((await belo.belo_list_contacts({ search: "mam" })).contacts).toHaveLength(1);
    expect((await belo.belo_list_contacts({ addressType: "EMAIL" })).contacts.map((c) => c.name)).toEqual(["Juan (roomie)"]);
  });
});

describe("conversión USDC → COLt: preview → confirm → awaiting_approval → pending → success", () => {
  it("belo_preview_swap (SELL de Andrea) responde con la forma exacta del real y vence a los 65 s, como el real", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "120.00" });
    expect(Object.keys(q).sort()).toEqual(["baseAmount", "expiresAt", "id", "pairCode", "price", "quoteAmount", "status", "type"]);
    expect(q).toMatchObject({ status: "pending", pairCode: "USDC/COLt", type: "SELL", quoteAmount: "120.00", baseAmount: "480000.00" });
    expect(q.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(q.price).toMatch(/^\d+\.\d{18}$/); // muchos decimales; la comisión va dentro del precio
    expect(q).not.toHaveProperty("fee");
    expect(q.expiresAt).toBe("2026-11-28T15:01:05.000Z");
    expect(await saldo(belo, "USDC")).toBe("514.04");
  });

  it("BUY como el dato observado: pagar con la moneda local; baseAmount = quoteAmount / price", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "BUY", quoteCurrency: "COLt", quoteAmount: "20000" });
    expect(q).toMatchObject({ status: "pending", type: "BUY", quoteAmount: "20000", baseAmount: "5.000000" });
    await expect(belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "BUY", quoteCurrency: "COLt", quoteAmount: "999999999" })).rejects.toThrow(/insufficient_funds/);
  });

  it("un BUY confirmado y aprobado mueve COLt → USDC", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "BUY", quoteCurrency: "COLt", quoteAmount: "20000" });
    await belo.belo_confirm_swap({ transactionId: q.id });
    await belo.simulado_aprobar_link({ transactionId: q.id, code: "482913" });
    expect((await belo.belo_get_transaction({ transactionId: q.id })).status).toBe("success");
    expect(await saldo(belo, "COLt")).toBe("392000.00");
    expect(await saldo(belo, "USDC")).toBe("519.04");
  });

  it("a los 60 s la cotización sigue vigente (antes vencía a los 30 s)", async () => {
    const { belo, avanzar } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "1.00" });
    avanzar(60_000);
    await expect(belo.belo_confirm_swap({ transactionId: q.id })).resolves.toMatchObject({ status: "awaiting_approval" });
  });

  it("la cotización vence a los 65 s, como la real: confirmarla después falla", async () => {
    const { belo, avanzar } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "1.00" });
    avanzar(66_000);
    await expect(belo.belo_confirm_swap({ transactionId: q.id })).rejects.toThrow(/venci/i);
  });

  it("rechaza pares no soportados y montos mayores al saldo", async () => {
    const { belo } = crear();
    await expect(belo.belo_preview_swap({ pairCode: "USDT/ARGt", type: "SELL", quoteCurrency: "USDT", quoteAmount: "1.00" })).rejects.toThrow();
    await expect(belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "9999.00" })).rejects.toThrow(/code: insufficient_funds/);
  });

  it("confirmar deja la transacción esperando el link de aprobación; nada se mueve todavía", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "120.00" });
    const tx = await belo.belo_confirm_swap({ transactionId: q.id, waitForApproval: false });
    expect(tx).toMatchObject({ id: q.id, type: "swap", status: "awaiting_approval" });
    expect(tx.approval?.url).toMatch(/^https:\/\/aprobar\.belo-zap\.test\//);
    expect(tx.approval?.expiresAt).toBe("2026-11-28T15:15:00.000Z");
    expect(await saldo(belo, "USDC")).toBe("514.04");
    expect((await belo.belo_confirm_swap({ transactionId: q.id })).id).toBe(tx.id); // idempotente
  });

  it("con el código correcto pasa a pending y al consultarla se liquida: success y saldos actualizados", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "120.00" });
    await belo.belo_confirm_swap({ transactionId: q.id });
    await expect(belo.simulado_aprobar_link({ transactionId: q.id, code: "000000" })).rejects.toThrow(/código/i);
    expect((await belo.belo_get_transaction({ transactionId: q.id })).status).toBe("awaiting_approval");
    expect((await belo.simulado_aprobar_link({ transactionId: q.id, code: "482913" })).status).toBe("pending");
    expect((await belo.belo_get_transaction({ transactionId: q.id })).status).toBe("success");
    expect(await saldo(belo, "USDC")).toBe("394.04");
    expect(await saldo(belo, "COLt")).toBe("892000.00");
    expect((await belo.belo_list_transactions({ limit: 1 })).transactions[0]).toMatchObject({ id: q.id, type: "swap", status: "success" });
  });

  it("si el link vence (15 min) la transacción falla sin mover dinero", async () => {
    const { belo, avanzar } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "120.00" });
    await belo.belo_confirm_swap({ transactionId: q.id });
    avanzar(16 * MIN);
    expect(await belo.simulado_aprobar_link({ transactionId: q.id, code: "482913" })).toMatchObject({ status: "failed", failureReason: "approval_expired" });
    expect(await saldo(belo, "USDC")).toBe("514.04");
  });

  it("no se puede confirmar una cotización vencida", async () => {
    const { belo, avanzar } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "1.00" });
    avanzar(16 * MIN);
    await expect(belo.belo_confirm_swap({ transactionId: q.id })).rejects.toThrow(/venci/i);
  });

  it("una falla de red después de confirmar crea la transacción; el reintento devuelve la misma", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "1.00" });
    belo.inyectarFallas(["despues"]);
    await expect(belo.belo_confirm_swap({ transactionId: q.id })).rejects.toBeInstanceOf(ErrorConexion);
    expect((await belo.belo_confirm_swap({ transactionId: q.id })).status).toBe("awaiting_approval");
  });
});

describe("error real sin saldo: texto (no JSON) con mensaje, hint y code", () => {
  it("el preview valida el saldo antes de cotizar y falla con las tres partes", async () => {
    const { belo } = crear();
    const error = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "9999.00" }).catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    const texto = (error as Error).message;
    expect(texto).toContain("Insufficient balance for this operation");
    expect(texto).toMatch(/hint:/i);
    expect(texto).toMatch(/code: insufficient_funds/);
    expect(() => JSON.parse(texto)).toThrow(); // no es JSON
    expect(belo.exportar().cotizaciones).toEqual({}); // no llegó a cotizar
  });
});

describe("envío por BELOTAG: preview_transfer → confirm_transfer → aprobación", () => {
  it("cotiza, confirma, se aprueba con el código y se liquida", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_transfer({ address: "marthab", addressType: "BELOTAG", currency: "USDC", quoteAmount: "300.00" });
    expect(q).toMatchObject({ amount: "300.00", fee: "0.00", debits: [{ currency: "USDC", amount: "300.00" }] });
    expect((await belo.belo_confirm_transfer({ transactionId: q.id })).status).toBe("awaiting_approval");
    await belo.simulado_aprobar_link({ transactionId: q.id, code: "482913" });
    expect((await belo.belo_get_transaction({ transactionId: q.id })).status).toBe("success");
    expect(await saldo(belo, "USDC")).toBe("214.04");
    const ultimo = (await belo.belo_list_transactions({ limit: 1 })).transactions[0];
    expect(ultimo).toMatchObject({ type: "transfer", metadata: { address: "marthab", addressType: "BELOTAG" } });
  });

  it("rechaza tipos de dirección que no existen y montos mayores al saldo", async () => {
    const { belo } = crear();
    await expect(belo.belo_preview_transfer({ address: "x", addressType: "IBAN" as never, currency: "USDC", quoteAmount: "1.00" })).rejects.toThrow();
    await expect(belo.belo_preview_transfer({ address: "marthab", addressType: "BELOTAG", currency: "USDC", quoteAmount: "5000.00" })).rejects.toThrow(/code: insufficient_funds/);
  });
});

describe("lo que no existe en el MCP real queda marcado como simulado", () => {
  it("congelar tarjeta es una herramienta simulado_*", async () => {
    const { belo } = crear();
    expect((await belo.simulado_congelar_tarjeta()).estado).toBe("congelada");
    expect(belo.llamadas).toContain("simulado_congelar_tarjeta");
  });

  it("el código del correo solo se lee con simulado_leer_codigo", async () => {
    const { belo } = crear();
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "1.00" });
    const tx = await belo.belo_confirm_swap({ transactionId: q.id });
    expect(JSON.stringify(tx)).not.toContain("482913"); // el real no devuelve el código
    expect(await belo.simulado_leer_codigo({ transactionId: q.id })).toBe("482913");
  });
});

describe("persistencia", () => {
  it("exporta y restaura cotizaciones, transacciones, códigos y tarjeta", async () => {
    const { belo } = crear();
    belo.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    const q = await belo.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "120.00" });
    await belo.belo_confirm_swap({ transactionId: q.id });
    await belo.simulado_congelar_tarjeta();
    const copia = new BeloSimulado(belo.exportar(), { ahora: () => Date.parse("2026-11-28T15:01:00Z") });
    expect((await copia.simulado_aprobar_link({ transactionId: q.id, code: "482913" })).status).toBe("pending");
    expect((await copia.simulado_estado_tarjeta()).estado).toBe("congelada");
    expect((await copia.belo_list_transactions({ limit: 50 })).pagination.total).toBe(41);
  });
});
