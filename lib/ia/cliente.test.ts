import { describe, expect, it, vi } from "vitest";
import { crearIaRemota } from "./cliente";

const respuesta = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });
const lectura = { montoUsd: 300, destinoTipo: "contacto", contacto: "Mamá", cuentaUltimos4: null, urgencia: false };

describe("crearIaRemota: el navegador solo habla con nuestro servidor, nunca ve keys", () => {
  it("interpretarPedido devuelve lo que valida el servidor", async () => {
    const f = vi.fn(async () => respuesta({ ok: true, proveedor: "claude", interpretacion: lectura }));
    const ia = crearIaRemota({ fetch: f as typeof fetch });
    expect(await ia.interpretarPedido("mandale 300 a mamá", ["Mamá"])).toEqual(lectura);
    expect(f).toHaveBeenCalledWith("/api/ia/interpretar", expect.objectContaining({ method: "POST" }));
  });

  it("lanza si el servidor dice ok:false, falla o responde algo raro", async () => {
    for (const f of [
      async () => respuesta({ ok: false, motivo: "sin_ia" }),
      async () => respuesta({}, 500),
      async () => respuesta({ ok: true, interpretacion: { montoUsd: "x" } }),
      async () => { throw new TypeError("network"); },
    ]) {
      await expect(crearIaRemota({ fetch: f as typeof fetch }).interpretarPedido("x", [])).rejects.toThrow();
    }
  });

  it("corta por timeout", async () => {
    const lento = (_u: string, init?: RequestInit) => new Promise<Response>((_, rej) => {
      init?.signal?.addEventListener("abort", () => rej(new Error("abort")));
    });
    const ia = crearIaRemota({ fetch: lento as typeof fetch, timeoutMs: 10 });
    await expect(ia.redactarExplicacion({ tipo: "propuesta", plantilla: "x", hechos: {} })).rejects.toThrow();
  });

  it("redactarExplicacion devuelve el texto y el nombre del proveedor real", async () => {
    const ia = crearIaRemota({ fetch: (async () => respuesta({ ok: true, proveedor: "gemini", texto: "Hola" })) as typeof fetch });
    expect(await ia.redactarExplicacion({ tipo: "escudo", plantilla: "x", hechos: {} })).toBe("Hola");
    expect(ia.nombre).toBe("gemini");
  });
});
