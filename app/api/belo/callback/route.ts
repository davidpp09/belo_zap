import { auth } from "@modelcontextprotocol/sdk/client/auth.js";
import { reiniciarConexion } from "@/lib/belo-real/conexion";
import { bloquearSiNoEsLocal, redirectDe, URL_MCP_BELO, URL_METADATOS_BELO } from "@/lib/belo-real/modo";
import { ProveedorOAuthBelo } from "@/lib/belo-real/proveedor-oauth";
import { guardarSesion, leerSesion } from "@/lib/belo-real/sesion";

export const dynamic = "force-dynamic";

function volver(peticion: Request, resultado: "conectado" | "error") {
  return Response.redirect(new URL(`/?belo=${resultado}`, peticion.url), 302);
}

export async function GET(peticion: Request) {
  const bloqueo = bloquearSiNoEsLocal(peticion);
  if (bloqueo) return bloqueo;

  const parametros = new URL(peticion.url).searchParams;
  const codigo = parametros.get("code");
  const { estadoOAuth } = await leerSesion();
  // El state evita que otra página nos haga terminar un login que no empezamos (CSRF).
  if (!codigo || !estadoOAuth || parametros.get("state") !== estadoOAuth) return volver(peticion, "error");

  try {
    await auth(new ProveedorOAuthBelo(redirectDe(peticion)), {
      serverUrl: URL_MCP_BELO,
      authorizationCode: codigo,
      resourceMetadataUrl: new URL(URL_METADATOS_BELO),
    });
    await guardarSesion({ verificador: undefined, estadoOAuth: undefined });
    reiniciarConexion();
    return volver(peticion, "conectado");
  } catch {
    return volver(peticion, "error");
  }
}
