// El adaptador traduce las formas del MCP real (texto, tipos de Belo) al dominio de Belo Zap.
import { describe, expect, it } from "vitest";
import actividad from "@/data/account.activity.json";
import type { Movimiento } from "@/lib/contrato";
import { AdaptadorBelo, MAX_PAGINAS_MOVIMIENTOS } from "./adaptador";
import type { TransaccionBelo } from "./belo/tipos";
import { BeloSimulado } from "./belo/simulado";
import { ErrorNegocioBelo } from "./errores";
import { ErrorConexion } from "@/lib/operaciones/reintentos";

const crear = () => new AdaptadorBelo(new BeloSimulado(undefined, { generarCodigo: () => "482913" }));

describe("AdaptadorBelo: lectura", () => {
  it("movimientos() devuelve los 40 movimientos de data/, en orden cronológico y en centavos", async () => {
    const movs = await crear().movimientos();
    expect(movs).toEqual(actividad.movimientos as Movimiento[]);
  });

  it("saldos() pasa los textos a centavos y COLt enteros, sin rendimientos (CNV)", async () => {
    const s = await crear().saldos();
    expect(s.saldos).toEqual([{ moneda: "USDC", disponible: 51404 }, { moneda: "COLt", disponible: 412000 }]);
    expect(JSON.stringify(s)).not.toMatch(/yield|earned/);
  });

  it("contactos() arma el nombre de destino que usa el escudo", async () => {
    const cs = await crear().contactos();
    expect(cs.map((c) => c.destino)).toEqual(["Mamá (belotag $marthab)", "Laura (belotag $laurap)", "Juan (roomie)"]);
    expect(cs[0].direccion).toEqual({ tipo: "BELOTAG", valor: "marthab" });
  });

  it("tasaUsdColt() sale de una cotización de belo_preview_swap", async () => {
    expect(await crear().tasaUsdColt()).toBe(4000);
  });
});

describe("AdaptadorBelo: conversión y envío con aprobación en Belo", () => {
  it("pedir → confirmar → aprobar con código → consultar: success con el movimiento", async () => {
    const belo = new BeloSimulado(undefined, { generarCodigo: () => "482913" });
    belo.simularCobroEntrante(300000, "Cliente Studio NY", "deel"); // sin el cobro no alcanza el saldo
    const a = new AdaptadorBelo(belo);
    const cot = await a.pedirConversion(120000);
    expect(cot).toMatchObject({ tasa: 4000, recibeColt: 4_800_000 });
    const e1 = await a.confirmar("swap", cot.transaccionId);
    expect(e1.estado).toBe("awaiting_approval");
    expect(e1.aprobacion).toMatchObject({ transaccionId: cot.transaccionId, codigoDemo: "482913" });
    expect((await a.aprobarConCodigoSimulado(cot.transaccionId, "482913")).estado).toBe("pending");
    const e3 = await a.consultar(cot.transaccionId);
    expect(e3).toMatchObject({ estado: "success", movimientoId: cot.transaccionId });
    expect((await a.movimientos()).at(-1)).toMatchObject({ tipo: "conversion", monto: 120000, contraparte: "Conversión a COLt" });
    expect((await a.saldos()).saldos[1]).toEqual({ moneda: "COLt", disponible: 412000 + 4_800_000 });
  });

  it("un envío a un contacto usa su dirección real (BELOTAG) y queda con su nombre en movimientos", async () => {
    const a = crear();
    const [mama] = await a.contactos();
    const cot = await a.pedirEnvio(mama.direccion, 30000);
    await a.confirmar("transfer", cot.transaccionId);
    await a.aprobarConCodigoSimulado(cot.transaccionId, "482913");
    await a.consultar(cot.transaccionId);
    expect((await a.movimientos()).at(-1)).toMatchObject({ tipo: "envio", monto: 30000, contraparte: "Mamá (belotag $marthab)", canal: "belotag" });
  });

  it("si vence el link, consultar devuelve failed con el motivo approval_expired", async () => {
    let ahora = Date.parse("2026-11-28T15:00:00Z");
    const a = new AdaptadorBelo(new BeloSimulado(undefined, { ahora: () => ahora }));
    const cot = await a.pedirConversion(100);
    await a.confirmar("swap", cot.transaccionId);
    ahora += 16 * 60_000;
    expect(await a.consultar(cot.transaccionId)).toMatchObject({ estado: "failed", motivo: "approval_expired" });
  });
});

describe("AdaptadorBelo: errores del MCP", () => {
  it("sin saldo, el preview de conversión falla con un error de dominio en español (nunca el texto crudo)", async () => {
    const error = await crear().pedirConversion(999_999).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorNegocioBelo);
    expect(error).toMatchObject({ codigo: "insufficient_funds", message: "No te alcanza el saldo para esta operación" });
    expect(String((error as Error).message)).not.toMatch(/insufficient|balance|hint/i);
  });

  it("lo mismo para el preview de envío", async () => {
    const a = crear();
    const [mama] = await a.contactos();
    await expect(a.pedirEnvio(mama.direccion, 999_999)).rejects.toMatchObject({ codigo: "insufficient_funds", message: "No te alcanza el saldo para esta operación" });
  });

  it("los cortes de red no se traducen: siguen siendo ErrorConexion para poder reintentar", async () => {
    const belo = new BeloSimulado();
    const a = new AdaptadorBelo(belo);
    const cot = await a.pedirConversion(100);
    belo.inyectarFallas(["antes"]);
    await expect(a.confirmar("swap", cot.transaccionId)).rejects.toBeInstanceOf(ErrorConexion);
  });

  it("si ya no alcanza ni para cotizar 1 USDC, tasaUsdColt usa la última tasa conocida", async () => {
    const belo = new BeloSimulado(undefined, { generarCodigo: () => "482913" });
    const a = new AdaptadorBelo(belo);
    expect(await a.tasaUsdColt()).toBe(4000);
    const [mama] = await a.contactos();
    const cot = await a.pedirEnvio(mama.direccion, 51404); // vacía el saldo USDC
    await a.confirmar("transfer", cot.transaccionId);
    await a.aprobarConCodigoSimulado(cot.transaccionId, "482913");
    await a.consultar(cot.transaccionId);
    expect(await a.tasaUsdColt()).toBe(4000);
    const sinHistoria = new AdaptadorBelo(new BeloSimulado(belo.exportar()));
    await expect(sinHistoria.tasaUsdColt()).rejects.toMatchObject({ message: "No te alcanza el saldo para esta operación" });
  });
});

describe("AdaptadorBelo: respuesta observada del preview (forma exacta del real)", () => {
  const respuestaReal = {
    id: "3f1c2a9e-8b7d-4c6e-9f10-2a3b4c5d6e7f", status: "pending", pairCode: "USDC/COLt", type: "SELL",
    price: "3987.554999999999999999", baseAmount: "4785065.999999", quoteAmount: "1200.00", expiresAt: "2026-11-28T15:00:30.000Z",
  };
  const clienteFalso = { belo_preview_swap: async () => respuestaReal } as unknown as ConstructorParameters<typeof AdaptadorBelo>[0];

  it("acepta price y baseAmount con muchos decimales, sin fee: tasa con 2 decimales y COLt enteros", async () => {
    const a = new AdaptadorBelo(clienteFalso);
    expect(await a.pedirConversion(120000)).toEqual({
      transaccionId: respuestaReal.id, venceEn: respuestaReal.expiresAt, tasa: 3987.55, recibeColt: 4_785_066,
    });
    expect(await a.tasaUsdColt()).toBe(3987.55);
  });
});

describe("AdaptadorBelo: paginación con tope (MCP real)", () => {
  const tx = (n: number): TransaccionBelo => ({
    id: `tx_${n}`, type: "deposit", status: "success", currency: "USDC", amount: "1.00",
    createdAt: `2026-11-2${n % 10}T10:00:00Z`, metadata: {},
  });

  function clienteConPaginas(pagina: (page: number) => { transactions: TransaccionBelo[]; pagination: unknown }) {
    const pedidas: number[] = [];
    const base = new BeloSimulado();
    const cliente = Object.assign(Object.create(base), {
      belo_list_contacts: async () => ({ contacts: [] }),
      belo_list_transactions: async ({ page }: { page: number }) => (pedidas.push(page), pagina(page)),
    });
    return { adaptador: new AdaptadorBelo(cliente), pedidas };
  }

  it(`si la respuesta no trae totalPages, se detiene en ${MAX_PAGINAS_MOVIMIENTOS} páginas`, async () => {
    const { adaptador, pedidas } = clienteConPaginas((p) => ({ transactions: [tx(p)], pagination: { page: p, hasMore: true } }));
    const movs = await adaptador.movimientos();
    expect(pedidas).toEqual([1, 2, 3, 4, 5]);
    expect(movs).toHaveLength(5);
  });

  it("aunque totalPages diga 100, no pide más de 5", async () => {
    const { adaptador, pedidas } = clienteConPaginas((p) => ({ transactions: [tx(p)], pagination: { page: p, totalPages: 100 } }));
    await adaptador.movimientos();
    expect(pedidas).toEqual([1, 2, 3, 4, 5]);
  });

  it("una página vacía corta la lectura", async () => {
    const { adaptador, pedidas } = clienteConPaginas((p) => ({ transactions: p < 3 ? [tx(p)] : [], pagination: { page: p } }));
    expect(await adaptador.movimientos()).toHaveLength(2);
    expect(pedidas).toEqual([1, 2, 3]);
  });
});
