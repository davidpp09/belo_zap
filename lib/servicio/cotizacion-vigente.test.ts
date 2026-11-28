// Aprobar después de que venció la cotización (65 s) no falla: se renueva sola, como en Belo.
import { describe, expect, it } from "vitest";
import type { PropuestaReparto, ResultadoCobro } from "@/lib/contrato";
import { almacenMemoria } from "@/lib/persistencia/almacen";
import { aprobarHastaConfirmar } from "./ayudas-prueba";
import { ServicioBeloZap } from "./servicio";

const SEG = 1000;
const MIN = 60 * SEG;
let n = 0;

function crear() {
  let ahora = Date.parse("2026-11-28T15:00:00Z");
  const svc = new ServicioBeloZap({ almacen: almacenMemoria(), dormir: async () => {}, nuevaLlave: () => `idem_cot_${++n}`, reloj: () => ahora });
  return { svc, avanzar: (ms: number) => { ahora += ms; } };
}
async function propuestaDe(r: Promise<ResultadoCobro>): Promise<PropuestaReparto> {
  const x = await r;
  if (x.tipo !== "propuesta") throw new Error(x.tipo);
  return x.propuesta;
}
const veces = (s: ServicioBeloZap, h: string) => s.mcp.llamadas.filter((l) => l === h).length;
const colt = async (s: ServicioBeloZap) => (await s.obtenerSaldos()).saldos.find((x) => x.moneda === "COLt")?.disponible;

describe("cotización vigente al aprobar", () => {
  it("aprobar a los 5 minutos de creada la propuesta funciona y mueve una sola vez", async () => {
    const { svc, avanzar } = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    avanzar(5 * MIN);
    const e = await svc.aprobar(p.id, p.llaveIdempotencia);
    expect(e.estado).toBe("esperando_aprobacion");
    expect(e.convertirEnColt).toBe(4_800_000);
    expect(await svc.aprobar(p.id, p.llaveIdempotencia)).toEqual(e); // misma llave: no pide otra vez
    expect(veces(svc, "belo_confirm_swap")).toBe(1);
    await svc.aprobarConCodigo(p.id, e.aprobacionBelo!.codigoDemo!);
    const fin = await svc.consultarOperacion(p.id);
    expect(fin.tipo === "propuesta" && fin.propuesta.estado).toBe("confirmada");
    expect((await svc.obtenerMovimientos(50)).filter((m) => m.tipo === "conversion" && m.fecha.startsWith("2026-11"))).toHaveLength(1);
    expect(await colt(svc)).toBe(412000 + 4_800_000);
    expect((await svc.obtenerTraza(p.id)).map((t) => t.accion).join("\n")).toMatch(/cotización.*venció.*nueva/i);
  });

  it("dentro de los 65 s confirma la misma cotización que se mostró, sin pedir otra", async () => {
    const { svc, avanzar } = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    const antes = veces(svc, "belo_preview_swap");
    avanzar(10 * SEG);
    expect((await svc.aprobar(p.id, p.llaveIdempotencia)).estado).toBe("esperando_aprobacion");
    expect(veces(svc, "belo_preview_swap")).toBe(antes);
  });

  it("si el precio nuevo cambia 2 % o menos, actualiza los montos y sigue al link sin preguntar", async () => {
    const { svc, avanzar } = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    svc.mcp.cambiarPrecioSimulado(3950); // −1,25 %
    avanzar(5 * MIN);
    const e = await svc.aprobar(p.id, p.llaveIdempotencia);
    expect(e.estado).toBe("esperando_aprobacion");
    expect(e).toMatchObject({ convertirEnColt: 4_740_000, tasaUsdColt: 3950 });
    expect(veces(svc, "belo_confirm_swap")).toBe(1);
  });

  it("si cambia más de 2 %, vuelve a pedir confirmación con los montos nuevos en vez de seguir", async () => {
    const { svc, avanzar } = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    svc.mcp.cambiarPrecioSimulado(3900); // −2,5 %
    avanzar(5 * MIN);
    const r = await svc.aprobar(p.id, p.llaveIdempotencia);
    expect(r.estado).toBe("pendiente");
    expect(r).toMatchObject({ convertirEnColt: 4_680_000, tasaUsdColt: 3900 });
    expect(r.explicacion).toMatch(/cotización.*cambió/i);
    expect(r.explicacion).toContain("COLt 4.680.000");
    expect(veces(svc, "belo_confirm_swap")).toBe(0);
    expect((await svc.obtenerTraza(p.id)).at(-1)).toMatchObject({ resultado: "riesgo" });
    const e = await svc.aprobar(p.id, p.llaveIdempotencia); // la persona vuelve a aprobar con los montos nuevos
    expect(e.estado).toBe("esperando_aprobacion");
    expect(e.convertirEnColt).toBe(4_680_000);
    expect(veces(svc, "belo_confirm_swap")).toBe(1);
  });
});

describe("texto de la traza al renovar", () => {
  it("dice que venció a los 65 s, no a los 30", async () => {
    const { svc, avanzar } = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    avanzar(5 * MIN);
    await aprobarHastaConfirmar(svc, p);
    const traza = (await svc.obtenerTraza(p.id)).map((x) => x.accion).join(" ");
    expect(traza).toContain("más de 65 s");
    expect(traza).not.toContain("30 s");
  });
});
