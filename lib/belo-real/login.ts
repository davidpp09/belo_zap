// SOLO SERVIDOR. Decide a dónde mandar a la persona tras pedir el login a Belo.
// "conectado" solo si el SDK dice AUTHORIZED; sin URL de Belo a la cual ir, es un error.
export function destinoTrasLogin(resultado: "AUTHORIZED" | "REDIRECT", urlBelo: URL | undefined): "conectado" | "error" | URL {
  if (resultado === "AUTHORIZED") return "conectado";
  return urlBelo ?? "error";
}
