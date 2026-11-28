// SOLO SERVIDOR. Decide a dónde mandar a la persona tras pedir el login a Belo.
// "conectado" solo si el SDK dice AUTHORIZED; sin URL de Belo a la cual ir, es un error.
export function destinoTrasLogin(resultado: "AUTHORIZED" | "REDIRECT", urlBelo: URL | undefined): "conectado" | "error" | URL {
  if (resultado === "AUTHORIZED") return "conectado";
  return urlBelo ?? "error";
}

interface SesionCallback {
  estadoOAuth?: string;
  estadoUsado?: string;
  tokens?: unknown;
}

/**
 * Qué hacer cuando Belo devuelve a la persona. El navegador a veces pide dos veces la misma vuelta:
 * la primera canjea el código y guarda el state como usado; la repetida, si ya hay tokens, solo dice conectado.
 */
export function accionCallback(
  vuelta: { codigo: string | null; state: string | null },
  sesion: SesionCallback,
): "canjear" | "conectado" | "error" {
  if (!vuelta.codigo || !vuelta.state) return "error";
  if (sesion.estadoOAuth && vuelta.state === sesion.estadoOAuth) return "canjear";
  if (sesion.estadoUsado && vuelta.state === sesion.estadoUsado && sesion.tokens) return "conectado";
  return "error";
}
