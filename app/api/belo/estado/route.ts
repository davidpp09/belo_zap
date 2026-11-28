import { bloquearSiNoEsLocal } from "@/lib/belo-real/modo";
import { leerSesion } from "@/lib/belo-real/sesion";

export const dynamic = "force-dynamic";

// Solo dice si hay sesión. Nunca devuelve el token ni datos de la cuenta.
export async function GET(peticion: Request) {
  const bloqueo = bloquearSiNoEsLocal(peticion);
  if (bloqueo) return bloqueo;

  const { tokens } = await leerSesion();
  return Response.json({ activo: true, conectado: Boolean(tokens?.access_token) });
}
