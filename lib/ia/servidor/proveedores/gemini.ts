// Adaptador Gemini: Interactions API (v1beta) con salida JSON según esquema.
// La forma de la respuesta se valida a la defensiva: cualquier cosa inesperada lanza y se usa el respaldo.
import { z } from "zod";
import { ErrorIa } from "../../errores";
import { esquemaInterpretacion, JSON_SCHEMA_INTERPRETACION } from "../../esquemas";
import { mensajeInterpretar, mensajeRedactar, SISTEMA_INTERPRETAR, SISTEMA_REDACTAR } from "../../prompts";
import type { ProveedorIa } from "../../tipos";
import { type OpcionesHttp, parsearJsonDelModelo, postJson } from "../http";

export const MODELO_GEMINI = "gemini-3.5-flash-lite";
const URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";

const esquemaRespuesta = z.object({
  status: z.string(),
  steps: z.array(z.object({
    type: z.string(),
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
  })),
});

/** Texto del último paso del modelo (lo que el SDK llama output_text). */
function textoDeSalida(json: unknown): string {
  const r = esquemaRespuesta.safeParse(json);
  if (!r.success) throw new ErrorIa("respuesta de Gemini con forma inesperada");
  if (r.data.status !== "completed") throw new ErrorIa(`Gemini terminó con ${r.data.status}`);
  const ultimo = [...r.data.steps].reverse().find((s) => s.type === "model_output");
  const texto = (ultimo?.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("").trim();
  if (!texto) throw new ErrorIa("Gemini devolvió contenido vacío");
  return texto;
}

export function crearProveedorGemini({ apiKey, modelo = MODELO_GEMINI, fetch: f = fetch, timeoutMs }: OpcionesHttp): ProveedorIa {
  async function interactuar(sistema: string, entrada: string, extra: Record<string, unknown>): Promise<string> {
    const json = await postJson(f, URL, { "x-goog-api-key": apiKey, "Api-Revision": API_REVISION }, {
      model: modelo,
      system_instruction: sistema,
      input: entrada,
      stream: false,
      store: false,
      ...extra,
    }, timeoutMs);
    return textoDeSalida(json);
  }

  return {
    nombre: "gemini",
    async interpretarPedido(texto, contactos) {
      const salida = await interactuar(SISTEMA_INTERPRETAR, mensajeInterpretar(texto, contactos), {
        response_format: { type: "text", mime_type: "application/json", schema: JSON_SCHEMA_INTERPRETACION },
      });
      return esquemaInterpretacion.parse(parsearJsonDelModelo(salida));
    },
    async redactarExplicacion(pedido) {
      return interactuar(SISTEMA_REDACTAR, mensajeRedactar(pedido), {});
    },
  };
}
