// En el servicio: simularCobro responde sin esperar a la IA; completarPropuesta trae el texto final.
import { describe, expect, it, vi } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import type { PropuestaReparto, ResultadoCobro } from "@/lib/contrato";
import type { ProveedorIa } from "@/lib/ia/tipos";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

const TEXTO_IA = "Recibiste USD 3.000. Te propongo convertir solo USD 1.200 para tus gastos y dejar USD 600 libres.";

/** IA que no responde hasta que el test la suelta. */
function iaControlada(texto = TEXTO_IA) {
  let soltar!: () => void;
  const compuerta = new Promise<void>((r) => { soltar = r; });
  const ia = {
    nombre: "lenta",
    interpretarPedido: vi.fn(async () => { throw new Error("no aplica"); }),
    redactarExplicacion: vi.fn(async () => { await compuerta; return texto; }),
  } satisfies ProveedorIa;
  return { ia, soltar };
}

let n = 0;
const crear = (almacen: Almacen, ia?: ProveedorIa) =>
  new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => `idem_cr_${++n}`, ia });

async function propuestaDe(r: Promise<ResultadoCobro>): Promise<PropuestaReparto> {
  const x = await r;
  if (x.tipo !== "propuesta") throw new Error(x.tipo);
  return x.propuesta;
}

describe("propuesta rápida en el servicio", () => {
  it("simularCobro responde con la plantilla mientras la IA todavía no respondió", async () => {
    const { ia, soltar } = iaControlada();
    const svc = crear(almacenMemoria(), ia);
    const p = await propuestaDe(svc.simularCobro(300000)); // resuelve aunque la IA siga colgada
    expect(p.estado).toBe("pendiente");
    expect(p.explicacion).toContain("Te propongo convertir solo USD 1.200");
    soltar();
    const final = await svc.completarPropuesta(p.id);
    expect(final.explicacion).toBe(TEXTO_IA);
    expect(final.reparto).toEqual(p.reparto);
  });

  it("la IA arranca sola y se llama una sola vez aunque se pida dos veces", async () => {
    const { ia, soltar } = iaControlada();
    const svc = crear(almacenMemoria(), ia);
    const p = await propuestaDe(svc.simularCobro(300000));
    await Promise.resolve();
    expect(ia.redactarExplicacion).toHaveBeenCalledTimes(1);
    soltar();
    const [a, b] = await Promise.all([svc.completarPropuesta(p.id), svc.completarPropuesta(p.id)]);
    expect(a).toEqual(b);
    expect(await svc.completarPropuesta(p.id)).toEqual(a);
    expect(ia.redactarExplicacion).toHaveBeenCalledTimes(1);
  });

  it("se puede aprobar antes de que llegue el texto, y la IA no pisa la aprobación en curso", async () => {
    const { ia, soltar } = iaControlada();
    const svc = crear(almacenMemoria(), ia);
    const p = await propuestaDe(svc.simularCobro(300000));
    const aprobada = await svc.aprobar(p.id, p.llaveIdempotencia);
    expect(aprobada.estado).toBe("esperando_aprobacion");
    soltar();
    const final = await svc.completarPropuesta(p.id);
    expect(final.estado).toBe("esperando_aprobacion");
    expect(final.explicacion).toBe(aprobada.explicacion);
    expect(svc.mcp.llamadas.filter((l) => l === "belo_confirm_swap")).toHaveLength(1);
  });

  it("si la IA inventa una cifra, completarPropuesta devuelve la plantilla", async () => {
    const { ia, soltar } = iaControlada("Recibiste USD 3.000; te propongo convertir USD 2.000.");
    const svc = crear(almacenMemoria(), ia);
    const p = await propuestaDe(svc.simularCobro(300000));
    soltar();
    expect((await svc.completarPropuesta(p.id)).explicacion).toBe(p.explicacion);
    expect((await svc.obtenerTraza(p.id)).at(-1)).toMatchObject({ agente: "shadow", resultado: "riesgo" });
  });

  it("el texto final queda guardado: tras recargar no se vuelve a llamar a la IA", async () => {
    const { ia, soltar } = iaControlada();
    const almacen = almacenMemoria();
    const svc = crear(almacen, ia);
    const p = await propuestaDe(svc.simularCobro(300000));
    soltar();
    await svc.completarPropuesta(p.id);
    expect((await crear(almacen, ia).completarPropuesta(p.id)).explicacion).toBe(TEXTO_IA);
    expect(ia.redactarExplicacion).toHaveBeenCalledTimes(1);
  });

  it("ajustar responde al instante y la nueva propuesta tiene su propio texto de IA", async () => {
    const { ia, soltar } = iaControlada();
    const svc = crear(almacenMemoria(), ia);
    const p = await propuestaDe(svc.simularCobro(300000));
    const nueva = await propuestaDe(svc.ajustar(p.id, { ...reglasDefault, impuestosPct: 30 }));
    expect(nueva.reparto.impuestos).toBe(90000);
    soltar();
    expect((await svc.completarPropuesta(p.id)).estado).toBe("cancelada");
    const final = await svc.completarPropuesta(nueva.id);
    expect(final.estado).toBe("pendiente");
    expect(ia.redactarExplicacion).toHaveBeenCalledTimes(2); // la vieja empezó antes de cancelarse
  });

  it("sin IA, completarPropuesta devuelve la misma propuesta", async () => {
    const svc = crear(almacenMemoria());
    const p = await propuestaDe(svc.simularCobro(300000));
    expect(await svc.completarPropuesta(p.id)).toEqual(p);
  });

  it("una propuesta que no existe lanza error", async () => {
    await expect(crear(almacenMemoria()).completarPropuesta("prop_999")).rejects.toThrow();
  });
});
