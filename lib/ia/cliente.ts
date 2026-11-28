// IA vista desde el navegador: llama a nuestras rutas /api/ia/*. Nunca ve ni maneja keys.
import { z } from "zod";
import { ErrorIa } from "./errores";
import { esquemaInterpretacion, esquemaTextoRedactado } from "./esquemas";
import type { ProveedorIa } from "./tipos";

interface OpcionesCliente {
  fetch?: typeof fetch;
  base?: string;
  timeoutMs?: number;
}

const respuestaInterpretar = z.object({ ok: z.literal(true), proveedor: z.string().max(40), interpretacion: esquemaInterpretacion });
const respuestaRedactar = z.object({ ok: z.literal(true), proveedor: z.string().max(40), texto: esquemaTextoRedactado });

export function crearIaRemota({ fetch: f = (...a) => fetch(...a), base = "", timeoutMs = 10_000 }: OpcionesCliente = {}) {
  let proveedorReal = "remota";

  async function llamar(ruta: string, cuerpo: unknown): Promise<unknown> {
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), timeoutMs);
    try {
      const res = await f(`${base}${ruta}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(cuerpo),
        signal: control.signal,
      });
      if (!res.ok) throw new ErrorIa(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(reloj);
    }
  }

  const ia: ProveedorIa = {
    get nombre() {
      return proveedorReal;
    },
    async interpretarPedido(texto, contactos) {
      const r = respuestaInterpretar.safeParse(await llamar("/api/ia/interpretar", { texto, contactos }));
      if (!r.success) throw new ErrorIa("sin interpretación de la IA");
      proveedorReal = r.data.proveedor;
      return r.data.interpretacion;
    },
    async redactarExplicacion(pedido) {
      const r = respuestaRedactar.safeParse(await llamar("/api/ia/redactar", pedido));
      if (!r.success) throw new ErrorIa("sin redacción de la IA");
      proveedorReal = r.data.proveedor;
      return r.data.texto;
    },
  };
  return ia;
}
