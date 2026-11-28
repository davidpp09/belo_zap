// Errores de herramienta con la forma que devuelve el MCP real de Belo: texto plano (no JSON) en tres partes.
// Observado en belo_preview_swap sin saldo (28 nov 2026). El texto exacto del hint es aproximado.

export function errorHerramienta(mensaje: string, hint: string, code: string): Error {
  return new Error(`${mensaje}\nHint: ${hint}\ncode: ${code}`);
}

export const sinSaldo = () =>
  errorHerramienta(
    "Insufficient balance for this operation",
    "Check your balances with belo_get_balances or try a smaller amount.",
    "insufficient_funds",
  );
