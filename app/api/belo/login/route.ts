import { auth } from "@modelcontextprotocol/sdk/client/auth.js";
import { destinoTrasLogin } from "@/lib/belo-real/login";
import { bloquearSiNoEsLocal, redirectDe, URL_MCP_BELO, URL_METADATOS_BELO } from "@/lib/belo-real/modo";
import { SCOPES_BELO, tokenSinPermisos } from "@/lib/belo-real/permisos";
import { ProveedorOAuthBelo } from "@/lib/belo-real/proveedor-oauth";
import { guardarSesion, leerSesion } from "@/lib/belo-real/sesion";

export const dynamic = "force-dynamic";

export async function GET(peticion: Request) {
  const bloqueo = bloquearSiNoEsLocal(peticion);
  if (bloqueo) return bloqueo;

  const proveedor = new ProveedorOAuthBelo(redirectDe(peticion));
  try {
    // Un token pedido con menos permisos se descarta: si no, el SDK lo renueva y nunca pasa por Belo.
    if (tokenSinPermisos((await leerSesion()).tokens?.scope)) await guardarSesion({ tokens: undefined });
    const resultado = await auth(proveedor, {
      serverUrl: URL_MCP_BELO,
      scope: SCOPES_BELO,
      resourceMetadataUrl: new URL(URL_METADATOS_BELO),
    });
    const destino = destinoTrasLogin(resultado, proveedor.pendiente);
    if (destino instanceof URL) return Response.redirect(destino, 302);
    return Response.redirect(new URL(`/?belo=${destino}`, peticion.url), 302);
  } catch {
    return Response.redirect(new URL("/?belo=error", peticion.url), 302);
  }
}
