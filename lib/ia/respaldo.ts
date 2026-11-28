// Usar la IA sin depender de ella: si falla, no hay key o el Shadow rechaza el texto, queda lo determinista.
import { esquemaInterpretacion, esquemaTextoRedactado } from "./esquemas";
import type { InterpretacionIa, PedidoRedaccion, ProveedorIa } from "./tipos";
import { validarTextoIa } from "./validar-texto";

export interface ResultadoRedaccion {
  texto: string;
  fuente: "ia" | "plantilla";
  proveedor?: string;
  motivo?: string;
}

export async function interpretarConRespaldo(
  texto: string,
  contactos: string[],
  ia: ProveedorIa | undefined,
): Promise<{ lectura: InterpretacionIa | null; proveedor: string | null }> {
  if (!ia) return { lectura: null, proveedor: null };
  try {
    const r = esquemaInterpretacion.safeParse(await ia.interpretarPedido(texto, contactos));
    return { lectura: r.success ? r.data : null, proveedor: ia.nombre };
  } catch {
    return { lectura: null, proveedor: ia.nombre };
  }
}

export async function redactarConRespaldo(
  pedido: PedidoRedaccion & { permitidos: number[] },
  ia: ProveedorIa | undefined,
): Promise<ResultadoRedaccion> {
  const { permitidos, ...paraIa } = pedido;
  if (!ia) return { texto: pedido.plantilla, fuente: "plantilla", motivo: "sin IA configurada" };
  let texto: string;
  try {
    const r = esquemaTextoRedactado.safeParse(await ia.redactarExplicacion(paraIa));
    if (!r.success) return { texto: pedido.plantilla, fuente: "plantilla", proveedor: ia.nombre, motivo: "la IA devolvió un texto inválido" };
    texto = r.data;
  } catch {
    return { texto: pedido.plantilla, fuente: "plantilla", proveedor: ia.nombre, motivo: "la IA no respondió" };
  }
  const v = validarTextoIa(texto, permitidos);
  if (!v.ok) return { texto: pedido.plantilla, fuente: "plantilla", proveedor: ia.nombre, motivo: v.motivo };
  return { texto, fuente: "ia", proveedor: ia.nombre };
}
