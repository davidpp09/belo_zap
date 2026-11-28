// En el servicio: revisarEnvio responde sin esperar a la IA; completarRevision trae el texto final.
import { describe, expect, it, vi } from "vitest";
import escenarios from "@/data/escenarios.json";
import type { InterpretacionIa, ProveedorIa } from "@/lib/ia/tipos";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

const lectura: InterpretacionIa = { montoUsd: 1500, destinoTipo: "cuenta_nueva", contacto: null, cuentaUltimos4: null, urgencia: true };
const TEXTO_IA = "Frené tu envío de USD 1.500: rompe 2 de tus reglas y no se movió nada.";

/** IA que no responde hasta que el test la suelta. */
function iaControlada() {
  let soltar!: () => void;
  const compuerta = new Promise<void>((r) => { soltar = r; });
  const ia = {
    nombre: "lenta",
    interpretarPedido: vi.fn(async () => { await compuerta; return lectura; }),
    redactarExplicacion: vi.fn(async () => { await compuerta; return TEXTO_IA; }),
  } satisfies ProveedorIa;
  return { ia, soltar };
}

const crear = (almacen: Almacen, ia?: ProveedorIa) =>
  new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => "idem_x", ia });

describe("escudo rápido en el servicio", () => {
  it("revisarEnvio devuelve la alerta mientras la IA todavía no respondió", async () => {
    const { ia, soltar } = iaControlada();
    const svc = crear(almacenMemoria(), ia);
    const r = await svc.revisarEnvio(escenarios.pedidoEstafa.texto); // resuelve aunque la IA siga colgada
    expect(r.estado).toBe("bloqueada");
    expect(r.senales).toHaveLength(3);
    expect(r.explicacion).toContain("rompe 2 de tus reglas");
    soltar();
    const final = await svc.completarRevision(r.id);
    expect(final.explicacion).toBe(TEXTO_IA);
    expect(final.estado).toBe("bloqueada");
    expect(svc.mcp.llamadas).not.toContain("belo_confirm_swap");
  });

  it("la IA arranca sola en segundo plano y se llama una sola vez aunque se pida dos veces", async () => {
    const { ia, soltar } = iaControlada();
    const svc = crear(almacenMemoria(), ia);
    const r = await svc.revisarEnvio(escenarios.pedidoEstafa.texto);
    await vi.waitFor(() => expect(ia.interpretarPedido).toHaveBeenCalledTimes(1)); // arrancó sin que nadie la pida
    soltar();
    const [a, b] = await Promise.all([svc.completarRevision(r.id), svc.completarRevision(r.id)]);
    expect(a).toEqual(b);
    expect(await svc.completarRevision(r.id)).toEqual(a);
    expect(ia.interpretarPedido).toHaveBeenCalledTimes(1);
    expect(ia.redactarExplicacion).toHaveBeenCalledTimes(1);
  });

  it("el texto final queda guardado y se ve en la traza", async () => {
    const { ia, soltar } = iaControlada();
    const almacen = almacenMemoria();
    const svc = crear(almacen, ia);
    const r = await svc.revisarEnvio(escenarios.pedidoEstafa.texto);
    soltar();
    await svc.completarRevision(r.id);
    const recargado = crear(almacen, ia);
    expect((await recargado.completarRevision(r.id)).explicacion).toBe(TEXTO_IA);
    expect(ia.interpretarPedido).toHaveBeenCalledTimes(1);
    expect((await recargado.obtenerTraza(r.id)).map((p) => p.accion).join("\n")).toMatch(/IA \(lenta\) leyó/);
  });

  it("si se recarga antes de que la IA termine, completarRevision la retoma", async () => {
    const almacen = almacenMemoria();
    const r = await crear(almacen).revisarEnvio(escenarios.pedidoEstafa.texto); // sin IA: queda la plantilla
    const { ia, soltar } = iaControlada();
    soltar();
    const svc = crear(almacen, ia);
    expect((await svc.completarRevision(r.id)).explicacion).toBe(r.explicacion); // ya estaba completa
    expect(ia.interpretarPedido).not.toHaveBeenCalled();
  });

  it("sin IA, completarRevision devuelve la misma revisión", async () => {
    const svc = crear(almacenMemoria());
    const r = await svc.revisarEnvio(escenarios.pedidoEstafa.texto);
    expect(await svc.completarRevision(r.id)).toEqual(r);
  });

  it("una revisión que no existe lanza error", async () => {
    await expect(crear(almacenMemoria()).completarRevision("esc_999")).rejects.toThrow();
  });
});
