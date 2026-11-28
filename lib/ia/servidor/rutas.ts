// Lógica de las rutas /api/ia/*. Valida entrada y salida; nunca devuelve ni registra detalles del proveedor.
import { describirError } from "../errores";
import { esquemaCuerpoInterpretar, esquemaInterpretacion, esquemaPedidoRedaccion, esquemaTextoRedactado } from "../esquemas";
import type { ProveedorIa } from "../tipos";

const responder = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status });

async function leerCuerpo(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}

export async function manejarInterpretar(req: Request, proveedor: ProveedorIa | null): Promise<Response> {
  const cuerpo = esquemaCuerpoInterpretar.safeParse(await leerCuerpo(req));
  if (!cuerpo.success) return responder({ ok: false, motivo: "pedido_invalido" }, 400);
  if (!proveedor) return responder({ ok: false, motivo: "sin_ia" });
  try {
    const salida = esquemaInterpretacion.parse(await proveedor.interpretarPedido(cuerpo.data.texto, cuerpo.data.contactos));
    return responder({ ok: true, proveedor: proveedor.nombre, interpretacion: salida });
  } catch (e) {
    console.error(`[ia] ${proveedor.nombre} no pudo interpretar: ${describirError(e)}`);
    return responder({ ok: false, motivo: "error_ia" });
  }
}

export async function manejarRedactar(req: Request, proveedor: ProveedorIa | null): Promise<Response> {
  const cuerpo = esquemaPedidoRedaccion.safeParse(await leerCuerpo(req));
  if (!cuerpo.success) return responder({ ok: false, motivo: "pedido_invalido" }, 400);
  if (!proveedor) return responder({ ok: false, motivo: "sin_ia" });
  try {
    const texto = esquemaTextoRedactado.parse(await proveedor.redactarExplicacion(cuerpo.data));
    return responder({ ok: true, proveedor: proveedor.nombre, texto });
  } catch (e) {
    console.error(`[ia] ${proveedor.nombre} no pudo redactar: ${describirError(e)}`);
    return responder({ ok: false, motivo: "error_ia" });
  }
}
