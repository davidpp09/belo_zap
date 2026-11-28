// Con una meta activa, el reparto suma la línea de la meta: sale de lo libre y la explica la plantilla.
import { describe, expect, it } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import { McpSimulado } from "@/lib/mcp/simulado";
import { type DepsGranja, procesarCobroRapido } from "./orquestador";
import { hechosPropuesta, permitidosPropuesta } from "./pasos-ia";

function deps(aporteMeta?: DepsGranja["aporteMeta"]): DepsGranja & { mcp: McpSimulado } {
  let n = 0;
  return { mcp: new McpSimulado(), reglas: reglasDefault, nuevoId: (p) => `${p}_${++n}`, nuevaLlave: () => `idem_${n}`, aporteMeta };
}

async function propuesta(d: DepsGranja & { mcp: McpSimulado }) {
  const cobro = d.mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
  const r = await procesarCobroRapido(cobro.id, d);
  if (r.tipo !== "propuesta") throw new Error(r.tipo);
  return r.propuesta;
}

describe("cobro con meta activa", () => {
  it("aparta el aporte de la meta desde lo libre y guarda a qué meta va", async () => {
    const p = await propuesta(deps({ metaId: "meta_1", monto: 6667 }));
    expect(p.reparto).toEqual({ impuestos: 75000, ahorro: 45000, convertir: 120000, meta: 6667, libre: 53333 });
    expect(p.metaId).toBe("meta_1");
  });

  it("la plantilla lo explica con el número ya calculado", async () => {
    const p = await propuesta(deps({ metaId: "meta_1", monto: 6667 }));
    expect(p.explicacion).toContain("USD 66,67 van a tu meta");
    expect(p.explicacion).toContain("USD 533,33 quedan libres");
  });

  it("la IA solo puede usar el número de la meta que calculó el código", async () => {
    const p = await propuesta(deps({ metaId: "meta_1", monto: 6667 }));
    expect(permitidosPropuesta(p, reglasDefault)).toContain(6667);
    expect(hechosPropuesta(p, reglasDefault).aparta_para_tu_meta).toContain("USD 66,67");
  });

  it("sin meta, nada cambia: meta 0 y sin metaId", async () => {
    const p = await propuesta(deps());
    expect(p.reparto.meta).toBe(0);
    expect(p.metaId).toBeUndefined();
    expect(p.explicacion).not.toContain("meta");
  });
});
