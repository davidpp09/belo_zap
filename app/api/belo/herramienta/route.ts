import { UnauthorizedError } from "@modelcontextprotocol/sdk/client/auth.js";
import { ErrorHerramientaBelo, llamarHerramienta } from "@/lib/belo-real/conexion";
import { asegurarHerramientaPermitida } from "@/lib/belo-real/herramientas";
import { bloquearSiNoEsLocal, redirectDe } from "@/lib/belo-real/modo";

export const dynamic = "force-dynamic";

interface Pedido {
  nombre?: unknown;
  args?: unknown;
}

export async function POST(peticion: Request) {
  const bloqueo = bloquearSiNoEsLocal(peticion);
  if (bloqueo) return bloqueo;

  const { nombre, args } = ((await peticion.json().catch(() => ({}))) ?? {}) as Pedido;
  try {
    asegurarHerramientaPermitida(nombre);
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 403 });
  }

  try {
    const resultado = await llamarHerramienta(nombre, args, redirectDe(peticion));
    return Response.json({ resultado });
  } catch (error) {
    if (error instanceof ErrorHerramientaBelo) {
      return Response.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof UnauthorizedError) {
      return Response.json({ error: "Falta conectar tu cuenta de Belo" }, { status: 401 });
    }
    return Response.json({ error: "No pudimos conectar con Belo" }, { status: 502 });
  }
}
