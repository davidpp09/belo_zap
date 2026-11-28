// Interfaz única de IA. La IA solo interpreta texto y redacta: nunca decide nada de dinero.

export const TIPOS_DESTINO = ["contacto", "cuenta_nueva", "desconocido"] as const;

/** Lo que la IA lee de un pedido en lenguaje natural. Es una sugerencia, no una orden. */
export interface InterpretacionIa {
  montoUsd: number | null;       // en dólares, como lo entendió la IA
  destinoTipo: (typeof TIPOS_DESTINO)[number];
  contacto: string | null;       // nombre exacto de la lista de contactos, si aplica
  cuentaUltimos4: string | null; // últimos 4 dígitos de una cuenta nueva, si aparecen
  urgencia: boolean;
}

/** Pedido de redacción: la plantilla ya trae todos los números calculados por código. */
export interface PedidoRedaccion {
  tipo: "propuesta" | "escudo";
  plantilla: string;
  hechos: Record<string, string>; // valores ya formateados ("USD 1.200")
}

/**
 * La implementan los adaptadores del servidor (OpenAI, Gemini, DeepSeek, Claude)
 * y el cliente del navegador que llama a /api/ia. Si algo falla, lanza: quien llama usa el respaldo.
 */
export interface ProveedorIa {
  readonly nombre: string;
  interpretarPedido(texto: string, contactos: string[]): Promise<InterpretacionIa>;
  redactarExplicacion(pedido: PedidoRedaccion): Promise<string>;
}
