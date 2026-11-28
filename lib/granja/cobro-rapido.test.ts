// La propuesta sale al instante con la plantilla; la IA solo reemplaza el texto después.
import { describe, expect, it, vi } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import type { ProveedorIa } from "@/lib/ia/tipos";
import { McpSimulado } from "@/lib/mcp/simulado";
import { completarPropuestaConIa, type DepsGranja, procesarCobroRapido } from "./orquestador";

const TEXTO_IA = "Recibiste USD 3.000. Te propongo convertir solo USD 1.200 para tus gastos y dejar USD 600 libres.";

function deps(texto = TEXTO_IA): DepsGranja & { mcp: McpSimulado; ia: ProveedorIa & { redactarExplicacion: ReturnType<typeof vi.fn> } } {
  let n = 0;
  const ia = {
    nombre: "falsa",
    interpretarPedido: vi.fn(async () => { throw new Error("no aplica"); }),
    redactarExplicacion: vi.fn(async () => texto),
  };
  return { mcp: new McpSimulado(), reglas: reglasDefault, ia, nuevoId: (p) => `${p}_${++n}`, nuevaLlave: () => `idem_${n}` };
}

async function rapida(d: DepsGranja & { mcp: McpSimulado }) {
  const cobro = d.mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
  const r = await procesarCobroRapido(cobro.id, d);
  if (r.tipo !== "propuesta") throw new Error(r.tipo);
  return r;
}

describe("procesarCobroRapido", () => {
  it("arma la propuesta con la plantilla sin llamar a la IA", async () => {
    const d = deps();
    const r = await rapida(d);
    expect(r.propuesta.estado).toBe("pendiente");
    expect(r.propuesta.reparto).toEqual({ impuestos: 75000, ahorro: 45000, convertir: 120000, libre: 60000, meta: 0 });
    expect(r.propuesta.explicacion).toContain("Te propongo convertir solo USD 1.200");
    expect(d.ia.redactarExplicacion).not.toHaveBeenCalled();
    expect(r.traza.map((p) => p.agente)).toEqual(["orquestador", "explorer", "shadow", "juez"]);
  });
});

describe("completarPropuestaConIa", () => {
  it("reemplaza el texto por el de la IA si el Shadow lo valida, sin tocar los números", async () => {
    const d = deps();
    const r = await rapida(d);
    const c = await completarPropuestaConIa({ propuesta: r.propuesta, traza: r.traza }, d);
    expect(c.propuesta.explicacion).toBe(TEXTO_IA);
    expect(c.propuesta.reparto).toEqual(r.propuesta.reparto);
    expect(c.propuesta.llaveIdempotencia).toBe(r.propuesta.llaveIdempotencia);
    expect(c.traza.at(-1)).toMatchObject({ agente: "shadow", resultado: "ok" });
  });

  it("si la IA inventa una cifra, se queda la plantilla y la traza lo marca", async () => {
    const d = deps("Recibiste USD 3.000; te propongo convertir USD 2.000.");
    const r = await rapida(d);
    const c = await completarPropuestaConIa({ propuesta: r.propuesta, traza: r.traza }, d);
    expect(c.propuesta.explicacion).toBe(r.propuesta.explicacion);
    expect(c.traza.at(-1)).toMatchObject({ agente: "shadow", resultado: "riesgo" });
  });

  it("no toca una propuesta que ya no está pendiente", async () => {
    const d = deps();
    const r = await rapida(d);
    const cancelada = { ...r.propuesta, estado: "cancelada" as const, explicacion: "Rechazaste la propuesta." };
    const c = await completarPropuestaConIa({ propuesta: cancelada, traza: r.traza }, d);
    expect(c.propuesta).toEqual(cancelada);
    expect(d.ia.redactarExplicacion).not.toHaveBeenCalled();
  });

  it("sin IA devuelve la propuesta tal cual", async () => {
    const d = { ...deps(), ia: undefined };
    const cobro = d.mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    const r = await procesarCobroRapido(cobro.id, d);
    if (r.tipo !== "propuesta") throw new Error(r.tipo);
    expect(await completarPropuestaConIa({ propuesta: r.propuesta, traza: r.traza }, d)).toEqual({ propuesta: r.propuesta, traza: r.traza });
  });
});
