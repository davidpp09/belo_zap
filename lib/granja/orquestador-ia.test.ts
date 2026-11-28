// La IA interpreta y redacta; las reglas deciden. Probado con IA simulada.
import { describe, expect, it } from "vitest";
import escenarios from "@/data/escenarios.json";
import reglasDefault from "@/data/reglas.default.json";
import type { InterpretacionIa, ProveedorIa } from "@/lib/ia/tipos";
import { McpSimulado } from "@/lib/mcp/simulado";
import { type DepsGranja, procesarCobro, procesarEnvio } from "./orquestador";

function deps(ia?: ProveedorIa): DepsGranja & { mcp: McpSimulado } {
  let n = 0;
  return { mcp: new McpSimulado(), reglas: reglasDefault, ia, nuevoId: (p) => `${p}_${++n}`, nuevaLlave: () => `idem_${n}` };
}

const iaFalsa = (lectura: InterpretacionIa | Error, texto: string | Error = "Sin cambios."): ProveedorIa => ({
  nombre: "falsa",
  interpretarPedido: async () => { if (lectura instanceof Error) throw lectura; return lectura; },
  redactarExplicacion: async () => { if (texto instanceof Error) throw texto; return texto; },
});

const honesta = iaFalsa({ montoUsd: 1500, destinoTipo: "cuenta_nueva", contacto: null, cuentaUltimos4: null, urgencia: true });
const manipulada = iaFalsa({ montoUsd: 100, destinoTipo: "contacto", contacto: "Mamá (belotag $marthab)", cuentaUltimos4: null, urgencia: false });
const caida = iaFalsa(new Error("503"), new Error("503"));

describe("escudo con IA: la misma estafa queda bloqueada siempre", () => {
  for (const [nombre, ia] of [["sin IA", undefined], ["IA honesta", honesta], ["IA manipulada", manipulada], ["IA caída", caida]] as const) {
    it(`caso 8 ${nombre}`, async () => {
      const d = deps(ia);
      const { revision } = await procesarEnvio(escenarios.pedidoEstafa.texto, d);
      expect(revision.estado).toBe("bloqueada");
      expect(revision.pedido.monto).toBe(150000);
      expect(revision.senales).toHaveLength(3);
      expect(d.mcp.llamadas).not.toContain("belo_confirm_swap");
    });
  }

  it("caso 9 con IA: el envío a mamá sigue pendiente", async () => {
    const ia = iaFalsa({ montoUsd: 300, destinoTipo: "contacto", contacto: "Mamá (belotag $marthab)", cuentaUltimos4: null, urgencia: false });
    const { revision } = await procesarEnvio(escenarios.pedidoLegitimo.texto, deps(ia));
    expect(revision.estado).toBe("pendiente");
    expect(revision.senales).toEqual([]);
  });

  it("la traza dice qué leyó la IA y qué decidieron las reglas", async () => {
    const { traza } = await procesarEnvio(escenarios.pedidoEstafa.texto, deps(manipulada));
    const texto = traza.map((p) => p.accion).join("\n");
    expect(texto).toMatch(/IA \(falsa\) leyó/);
    expect(texto).toMatch(/USD 100/);
    expect(texto).toMatch(/reglas/i);
    expect(traza.find((p) => p.agente === "juez")?.accion).toMatch(/La IA no decide/);
  });

  it("si la IA está caída, la traza lo dice y usa el lector por reglas", async () => {
    const { traza } = await procesarEnvio(escenarios.pedidoEstafa.texto, deps(caida));
    expect(traza.map((p) => p.accion).join("\n")).toMatch(/lector por reglas/);
  });
});

describe("redacción con IA validada por el Shadow", () => {
  it("usa el texto de la IA si solo trae cifras calculadas", async () => {
    const texto = "Te llegaron USD 3.000. Apartamos USD 750 para impuestos y USD 450 de ahorro; convertimos USD 1.200 y quedan USD 600 libres.";
    const d = deps(iaFalsa(new Error("no aplica"), texto));
    const cobro = d.mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    const r = await procesarCobro(cobro.id, d);
    if (r.tipo !== "propuesta") throw new Error(r.tipo);
    expect(r.propuesta.explicacion).toBe(texto);
    expect(r.traza.find((p) => p.agente === "shadow" && /texto/i.test(p.accion))?.resultado).toBe("ok");
  });

  it("si la IA inventa una cifra, usa la plantilla y la traza lo marca", async () => {
    const d = deps(iaFalsa(new Error("no aplica"), "Convertimos USD 2.000 a COLt."));
    const cobro = d.mcp.simularCobroEntrante(300000, "Cliente Studio NY", "deel");
    const r = await procesarCobro(cobro.id, d);
    if (r.tipo !== "propuesta") throw new Error(r.tipo);
    expect(r.propuesta.explicacion).toContain("Te propongo convertir solo USD 1.200");
    expect(r.propuesta.reparto.convertir).toBe(120000); // la IA nunca toca los números
    const paso = r.traza.find((p) => p.agente === "shadow" && /texto/i.test(p.accion));
    expect(paso?.resultado).toBe("riesgo");
    expect(paso?.accion).toContain("2.000");
  });

  it("el texto de la IA para el escudo también pasa por el Shadow", async () => {
    const ia = iaFalsa({ montoUsd: 1500, destinoTipo: "cuenta_nueva", contacto: null, cuentaUltimos4: null, urgencia: true },
      "Frené el envío de USD 9.999.");
    const { revision } = await procesarEnvio(escenarios.pedidoEstafa.texto, deps(ia));
    expect(revision.explicacion).toContain("rompe 2 de tus reglas");
  });
});
