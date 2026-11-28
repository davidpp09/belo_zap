import { auth } from "@modelcontextprotocol/sdk/client/auth.js";
import { bloquearSiNoEsLocal, redirectDe, URL_MCP_BELO, URL_METADATOS_BELO } from "@/lib/belo-real/modo";
import { ProveedorOAuthBelo, SCOPES_BELO } from "@/lib/belo-real/proveedor-oauth";

export const dynamic = "force-dynamic";

export async function GET(peticion: Request) {
  const bloqueo = bloquearSiNoEsLocal(peticion);
  if (bloqueo) return bloqueo;

  const proveedor = new ProveedorOAuthBelo(redirectDe(peticion));
  try {
    const resultado = await auth(proveedor, {
      serverUrl: URL_MCP_BELO,
      scope: SCOPES_BELO,
      resourceMetadataUrl: new URL(URL_METADATOS_BELO),
    });
    if (resultado === "AUTHORIZED" || !proveedor.pendiente) {
      return Response.redirect(new URL("/?belo=conectado", peticion.url), 302);
    }
    return Response.redirect(proveedor.pendiente, 302);
  } catch {
    return Response.redirect(new URL("/?belo=error", peticion.url), 302);
  }
}
