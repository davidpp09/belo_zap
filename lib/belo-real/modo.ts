// SOLO SERVIDOR. El modo real exige las dos cosas: BELO_MODO_REAL=1 en .env.local y una petición local.
// En Vercel la variable no existe y el host no es local: las rutas /api/belo/* responden 404.
export const URL_MCP_BELO = "https://b2b.belo.app/mcp";
export const URL_METADATOS_BELO = "https://b2b.belo.app/.well-known/oauth-protected-resource";

const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export function modoRealActivo(): boolean {
  return process.env.BELO_MODO_REAL === "1";
}

export function esPeticionLocal(peticion: Request): boolean {
  return HOSTS_LOCALES.has(new URL(peticion.url).hostname);
}

/** null si se puede seguir; si no, la respuesta 404 que hay que devolver. */
export function bloquearSiNoEsLocal(peticion: Request): Response | null {
  if (modoRealActivo() && esPeticionLocal(peticion)) return null;
  return Response.json({ error: "No encontrado" }, { status: 404 });
}

export function redirectDe(peticion: Request): string {
  return new URL("/api/belo/callback", peticion.url).toString();
}
