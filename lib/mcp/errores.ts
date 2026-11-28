// Errores de Belo ya traducidos al dominio: la persona ve un mensaje claro en español, nunca el texto crudo del MCP.

const MENSAJES: Record<string, string> = {
  insufficient_funds: "No te alcanza el saldo para esta operación",
  approval_expired: "El link de aprobación de Belo venció",
};

/** Mensaje para la persona a partir del code de Belo. Si no lo conocemos, uno genérico (nunca el code). */
export function mensajeParaPersona(codigo: string | undefined): string {
  return (codigo && MENSAJES[codigo]) || "Belo no pudo hacer esta operación";
}

/** Error de negocio de Belo (no de red): no se reintenta. `message` ya viene en español. */
export class ErrorNegocioBelo extends Error {
  constructor(readonly codigo: string) {
    super(mensajeParaPersona(codigo));
    this.name = "ErrorNegocioBelo";
  }
}

const CODE = /(?:^|\n)\s*code:\s*([a-z0-9_]+)/i;

/**
 * Si el error trae el formato del MCP real ("…\nHint: …\ncode: xxx"), lo convierte en ErrorNegocioBelo.
 * Lo demás (por ejemplo, un corte de red) se devuelve igual, para que se pueda reintentar.
 */
export function traducirErrorBelo(e: unknown): unknown {
  if (!(e instanceof Error)) return e;
  const m = CODE.exec(e.message);
  return m ? new ErrorNegocioBelo(m[1].toLowerCase()) : e;
}
