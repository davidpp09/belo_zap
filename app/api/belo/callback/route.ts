import { auth } from "@modelcontextprotocol/sdk/client/auth.js";
import { reiniciarConexion } from "@/lib/belo-real/conexion";
import { bloquearSiNoEsLocal, redirectDe, URL_MCP_BELO, URL_METADATOS_BELO } from "@/lib/belo-real/modo";
import { accionCallback } from "@/lib/belo-real/login";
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
  const state = parametros.get("state");
  // El state evita que otra página nos haga terminar un login que no empezamos (CSRF).
  const accion = accionCallback({ codigo, state }, await leerSesion());
  if (accion !== "canjear" || !codigo) return volver(peticion, accion === "conectado" ? "conectado" : "error");

  try {
    await auth(new ProveedorOAuthBelo(redirectDe(peticion)), {
      serverUrl: URL_MCP_BELO,
      authorizationCode: codigo,
      resourceMetadataUrl: new URL(URL_METADATOS_BELO),
    });
    await guardarSesion({ verificador: undefined, estadoOAuth: undefined, estadoUsado: state ?? undefined });
    reiniciarConexion();
    return volver(peticion, "conectado");
  } catch {
    return volver(peticion, "error");
  }
}
