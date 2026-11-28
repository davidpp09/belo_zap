// El escudo decide al instante con las reglas; la IA confirma o endurece después, nunca ablanda.
import { describe, expect, it, vi } from "vitest";
import escenarios from "@/data/escenarios.json";
import reglasDefault from "@/data/reglas.default.json";
import type { InterpretacionIa, ProveedorIa } from "@/lib/ia/tipos";
import { McpSimulado } from "@/lib/mcp/simulado";
import { completarRevisionConIa, revisarEnvioRapido } from "./envio";
import type { DepsGranja } from "./orquestador";

const MAMA = "Mamá (belotag $marthab)";

function deps(ia?: ProveedorIa): DepsGranja & { mcp: McpSimulado } {
  let n = 0;
  return { mcp: new McpSimulado(), reglas: reglasDefault, ia, nuevoId: (p) => `${p}_${++n}`, nuevaLlave: () => `idem_${n}` };
}

function iaFalsa(lectura: InterpretacionIa, texto = "Frené tu envío de USD 1.500: rompe 2 de tus reglas y no se movió nada.") {
  return {
    nombre: "falsa",
    interpretarPedido: vi.fn(async () => lectura),
    redactarExplicacion: vi.fn(async () => texto),
  } satisfies ProveedorIa;
}

const lecturaEstafa: InterpretacionIa = { montoUsd: 1500, destinoTipo: "cuenta_nueva", contacto: null, cuentaUltimos4: null, urgencia: true };

describe("revisarEnvioRapido: la alerta no espera a la IA", () => {
  it("decide la estafa al instante con las reglas, sin llamar a la IA", async () => {
    const ia = iaFalsa(lecturaEstafa);
    const d = deps(ia);
    const { revision, traza } = await revisarEnvioRapido(escenarios.pedidoEstafa.texto, d);
    expect(revision.estado).toBe("bloqueada");
    expect(revision.senales).toHaveLength(3);
    expect(revision.puedeCongelarTarjeta).toBe(true);
    expect(revision.explicacion).toContain("rompe 2 de tus reglas"); // plantilla
    expect(ia.interpretarPedido).not.toHaveBeenCalled();
    expect(ia.redactarExplicacion).not.toHaveBeenCalled();
    expect(traza.find((p) => p.agente === "juez")?.accion).toMatch(/La IA no decide/);
    expect(d.mcp.llamadas).not.toContain("belo_confirm_swap");
  });
});

describe("completarRevisionConIa", () => {
  it("con la IA, la estafa sigue bloqueada y el texto pasa a ser el de la IA (validado)", async () => {
    const d = deps(iaFalsa(lecturaEstafa));
    const rapida = await revisarEnvioRapido(escenarios.pedidoEstafa.texto, d);
    const { revision, traza } = await completarRevisionConIa(rapida, d);
    expect(revision.id).toBe(rapida.revision.id);
    expect(revision.estado).toBe("bloqueada");
    expect(revision.senales).toHaveLength(3);
    expect(revision.explicacion).toBe("Frené tu envío de USD 1.500: rompe 2 de tus reglas y no se movió nada.");
    expect(traza.length).toBeGreaterThan(rapida.traza.length);
    expect(traza.map((p) => p.accion).join("\n")).toMatch(/IA \(falsa\) leyó/);
    expect(traza.map((p) => p.accion).join("\n")).toMatch(/no cambia la decisión/);
  });

  it("la IA puede endurecer: lo que las reglas dejaron pendiente pasa a bloqueada", async () => {
    const d = deps(iaFalsa({ montoUsd: 300, destinoTipo: "cuenta_nueva", contacto: null, cuentaUltimos4: "4321", urgencia: true }));
    const rapida = await revisarEnvioRapido(escenarios.pedidoLegitimo.texto, d);
    expect(rapida.revision.estado).toBe("pendiente");
    const { revision, traza } = await completarRevisionConIa(rapida, d);
    expect(revision.estado).toBe("bloqueada");
    expect(revision.puedeCongelarTarjeta).toBe(true);
    expect(revision.pedido.destinoConHistorial).toBe(false);
    expect(traza.filter((p) => p.agente === "juez").at(-1)?.accion).toMatch(/endurecen/);
  });

  it("la IA nunca ablanda: un bloqueo por monto ilegible sigue bloqueado", async () => {
    const d = deps(iaFalsa({ montoUsd: 1500, destinoTipo: "contacto", contacto: MAMA, cuentaUltimos4: null, urgencia: false }));
    const rapida = await revisarEnvioRapido("mandale mil quinientos a mi mamá", d);
    expect(rapida.revision.estado).toBe("bloqueada");
    const { revision } = await completarRevisionConIa(rapida, d);
    expect(revision.estado).toBe("bloqueada");
  });

  it("caso 9 con IA que confirma: sigue pendiente, sin alertas", async () => {
    const d = deps(iaFalsa({ montoUsd: 300, destinoTipo: "contacto", contacto: MAMA, cuentaUltimos4: null, urgencia: false },
      "Tu envío de USD 300 a tu mamá está listo para que lo apruebes."));
    const { revision } = await completarRevisionConIa(await revisarEnvioRapido(escenarios.pedidoLegitimo.texto, d), d);
    expect(revision.estado).toBe("pendiente");
    expect(revision.senales).toEqual([]);
    expect(revision.explicacion).toContain("Tu envío de USD 300");
  });

  it("sin IA devuelve la revisión tal cual", async () => {
    const d = deps();
    const rapida = await revisarEnvioRapido(escenarios.pedidoEstafa.texto, d);
    expect(await completarRevisionConIa(rapida, d)).toEqual(rapida);
  });
});
