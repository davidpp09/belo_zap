// Si la persona ya activó a Zap. Es estado de la UI (no toca dinero), por eso vive aparte del servicio.
const CLAVE = "belozap:zap-activo";

export function zapActivado(): boolean {
  try {
    return window.localStorage.getItem(CLAVE) === "si";
  } catch {
    return false;
  }
}

export function marcarZapActivado(): void {
  try {
    window.localStorage.setItem(CLAVE, "si");
  } catch {
    // Sin almacenamiento (modo privado estricto): la demo sigue, solo vuelve a pedir activar.
  }
}
