// Esquemas para validar todo lo que entra y sale de la IA. Nada de un modelo se usa sin pasar por aquí.
import { z } from "zod";
import { TIPOS_DESTINO } from "./tipos";

export const LARGO_MAX_PEDIDO = 500;

export const esquemaInterpretacion = z.object({
  montoUsd: z.number().nullable(),
  destinoTipo: z.enum(TIPOS_DESTINO),
  contacto: z.string().max(120).nullable(),
  cuentaUltimos4: z.string().max(8).nullable(),
  urgencia: z.boolean(),
}).strict();

/** El mismo esquema en JSON Schema estricto (todo requerido, nulos como unión de tipos). */
export const JSON_SCHEMA_INTERPRETACION = {
  type: "object",
  properties: {
    montoUsd: { type: ["number", "null"], description: "Monto en dólares, o null si no hay un monto claro" },
    destinoTipo: { type: "string", enum: [...TIPOS_DESTINO] },
    contacto: { type: ["string", "null"], description: "Nombre exacto de la lista de contactos, o null" },
    cuentaUltimos4: { type: ["string", "null"], description: "Últimos 4 dígitos de la cuenta nueva, o null" },
    urgencia: { type: "boolean", description: "true si el pedido presiona con prisa" },
  },
  required: ["montoUsd", "destinoTipo", "contacto", "cuentaUltimos4", "urgencia"],
  additionalProperties: false,
} as const;

export const esquemaCuerpoInterpretar = z.object({
  texto: z.string().min(1).max(LARGO_MAX_PEDIDO),
  contactos: z.array(z.string().max(120)).max(30),
});

export const esquemaPedidoRedaccion = z.object({
  tipo: z.enum(["propuesta", "escudo"]),
  plantilla: z.string().min(1).max(1200),
  hechos: z.record(z.string().max(60), z.string().max(120)).refine((h) => Object.keys(h).length <= 30),
});

export const esquemaTextoRedactado = z.string().trim().min(1).max(800);
