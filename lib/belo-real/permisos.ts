// SOLO SERVIDOR. Permisos que pide el login a Belo.
// swaps:execute es el único permiso con el que Belo muestra belo_preview_swap (no hay uno de solo cotizar).
// Con él, el token podría confirmar un swap: lo impide la lista cerrada de herramientas (herramientas.ts).
// Nunca transfers:initiate: las transferencias siguen simuladas.
export const SCOPES_BELO = "account:read transactions:read swaps:execute offline_access";

/** offline_access no siempre vuelve en el scope del token; los demás sí tienen que estar. */
const REQUERIDOS = SCOPES_BELO.split(" ").filter((s) => s !== "offline_access");

/** true si el token guardado se pidió con menos permisos de los que pide hoy el login: hay que volver a entrar. */
export function tokenSinPermisos(scopeDelToken: string | undefined): boolean {
  const tiene = new Set((scopeDelToken ?? "").split(" ").filter(Boolean));
  return REQUERIDOS.some((s) => !tiene.has(s));
}
