// SOLO SERVIDOR. El modo real exige tres cosas: BELO_MODO_REAL=1 en .env.local, una petición local
// y que no venga de otra página web (Origin local). En Vercel la variable no existe: las rutas responden 404.
// El servidor además escucha solo en 127.0.0.1 (npm run dev), así que nadie de la red llega a él.
export const URL_MCP_BELO = "https://b2b.belo.app/mcp";
export const URL_METADATOS_BELO = "https://b2b.belo.app/.well-known/oauth-protected-resource";

const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export function modoRealActivo(): boolean {
  return process.env.BELO_MODO_REAL === "1";
}

function esHostLocal(url: string): boolean {
  try {
    return HOSTS_LOCALES.has(new URL(url).hostname);
  } catch {
    return false; // "null" u otro valor que no es URL
  }
}

export function esPeticionLocal(peticion: Request): boolean {
  return esHostLocal(peticion.url);
}

/**
 * Otra página abierta en el navegador no puede usar la sesión: si trae Origin, tiene que ser local.
 * Los POST además tienen que ser JSON con Origin (un form o text/plain entre sitios no pasa).
 * Sin Origin solo pasa una navegación GET (abrir el login o volver del callback de Belo).
 */
function origenPermitido(peticion: Request): boolean {
  const origen = peticion.headers.get("origin");
  if (origen !== null && !esHostLocal(origen)) return false;
  if (peticion.method === "GET" || peticion.method === "HEAD") return true;
  const tipo = peticion.headers.get("content-type") ?? "";
  return origen !== null && tipo.split(";")[0].trim().toLowerCase() === "application/json";
}

/** null si se puede seguir; si no, la respuesta (404 o 403) que hay que devolver. */
export function bloquearSiNoEsLocal(peticion: Request): Response | null {
  if (!modoRealActivo() || !esPeticionLocal(peticion)) return Response.json({ error: "No encontrado" }, { status: 404 });
  if (!origenPermitido(peticion)) return Response.json({ error: "Origen no permitido" }, { status: 403 });
  return null;
}

export function redirectDe(peticion: Request): string {
  return new URL("/api/belo/callback", peticion.url).toString();
}
