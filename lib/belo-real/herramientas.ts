// Lista cerrada: en modo real solo se lee y se cotiza. Ninguna herramienta que mueva dinero
// (belo_confirm_*, belo_accept_*) pasa de aquí, aunque el token tuviera permiso para usarla.
export const HERRAMIENTAS_PERMITIDAS = [
  "belo_get_balances",
  "belo_list_transactions",
  "belo_preview_swap",
  "belo_preview_transfer",
] as const;

export type HerramientaPermitida = (typeof HERRAMIENTAS_PERMITIDAS)[number];

const permitidas: ReadonlySet<string> = new Set(HERRAMIENTAS_PERMITIDAS);

export function asegurarHerramientaPermitida(nombre: unknown): HerramientaPermitida {
  if (typeof nombre !== "string" || !permitidas.has(nombre)) {
    throw new Error(`La herramienta ${JSON.stringify(nombre)} no está permitida en modo real`);
  }
  return nombre as HerramientaPermitida;
}
