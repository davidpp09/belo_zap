import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProveedorIa } from "../tipos";
import { manejarInterpretar, manejarRedactar } from "./rutas";

const post = (cuerpo: unknown) =>
  new Request("http://localhost/api/ia", { method: "POST", body: JSON.stringify(cuerpo), headers: { "content-type": "application/json" } });

const lectura = { montoUsd: 1500, destinoTipo: "cuenta_nueva", contacto: null, cuentaUltimos4: null, urgencia: true };
const proveedor = (x: Partial<ProveedorIa> = {}): ProveedorIa => ({
  nombre: "falso",
  interpretarPedido: async () => lectura as never,
  redactarExplicacion: async () => "Texto redactado.",
  ...x,
});

afterEach(() => vi.restoreAllMocks());

describe("POST /api/ia/interpretar", () => {
  it("devuelve la interpretación validada y el proveedor", async () => {
    const res = await manejarInterpretar(post({ texto: "urgente 1.500 a cuenta nueva", contactos: ["Mamá"] }), proveedor());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, proveedor: "falso", interpretacion: lectura });
  });

  it("sin IA configurada responde ok:false (el cliente usa el parser)", async () => {
    const res = await manejarInterpretar(post({ texto: "hola", contactos: [] }), null);
    expect(await res.json()).toEqual({ ok: false, motivo: "sin_ia" });
  });

  it("rechaza cuerpos inválidos o demasiado largos con 400", async () => {
    expect((await manejarInterpretar(post({ texto: 5 }), proveedor())).status).toBe(400);
    expect((await manejarInterpretar(post({ texto: "a".repeat(501), contactos: [] }), proveedor())).status).toBe(400);
    expect((await manejarInterpretar(new Request("http://x", { method: "POST", body: "{no json" }), proveedor())).status).toBe(400);
  });

  it("si el proveedor falla, ok:false sin filtrar detalles ni la key, ni en la respuesta ni en los logs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await manejarInterpretar(post({ texto: "x", contactos: [] }),
      proveedor({ interpretarPedido: async () => { throw new Error("401 invalid x-api-key sk-ant-secreta"); } }));
    const cuerpo = JSON.stringify(await res.json());
    expect(cuerpo).toBe(JSON.stringify({ ok: false, motivo: "error_ia" }));
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain("sk-ant");
  });

  it("si la IA devuelve algo fuera del esquema, ok:false", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await manejarInterpretar(post({ texto: "x", contactos: [] }),
      proveedor({ interpretarPedido: async () => ({ montoUsd: "mucho" }) as never }));
    expect((await res.json()).ok).toBe(false);
  });
});

describe("POST /api/ia/redactar", () => {
  it("devuelve el texto redactado", async () => {
    const res = await manejarRedactar(post({ tipo: "propuesta", plantilla: "Base.", hechos: { cobro: "USD 3.000" } }), proveedor());
    expect(await res.json()).toEqual({ ok: true, proveedor: "falso", texto: "Texto redactado." });
  });

  it("valida el cuerpo", async () => {
    expect((await manejarRedactar(post({ tipo: "otro", plantilla: "x", hechos: {} }), proveedor())).status).toBe(400);
  });
});
