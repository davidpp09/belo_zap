// Adaptador OpenAI (por defecto): Chat Completions con Structured Outputs (json_schema estricto).
import { z } from "zod";
import { ErrorIa } from "../../errores";
import { esquemaInterpretacion, JSON_SCHEMA_INTERPRETACION } from "../../esquemas";
import { mensajeInterpretar, mensajeRedactar, SISTEMA_INTERPRETAR, SISTEMA_REDACTAR } from "../../prompts";
import type { ProveedorIa } from "../../tipos";
import { type OpcionesHttp, parsearJsonDelModelo, postJson } from "../http";

export const MODELO_OPENAI = "gpt-5.4-mini";
const URL = "https://api.openai.com/v1/chat/completions";

const esquemaRespuesta = z.object({
  choices: z.array(z.object({
    finish_reason: z.string().nullable(),
    message: z.object({ content: z.string().nullable(), refusal: z.string().nullable().optional() }),
  })).min(1),
});

export function crearProveedorOpenai({ apiKey, modelo = MODELO_OPENAI, fetch: f = fetch, timeoutMs }: OpcionesHttp): ProveedorIa {
  async function completar(sistema: string, usuario: string, extra: Record<string, unknown>): Promise<string> {
    const json = await postJson(f, URL, { authorization: `Bearer ${apiKey}` }, {
      model: modelo,
      messages: [{ role: "system", content: sistema }, { role: "user", content: usuario }],
      max_completion_tokens: 2000,
      ...extra,
    }, timeoutMs);
    const r = esquemaRespuesta.safeParse(json);
    if (!r.success) throw new ErrorIa("respuesta de OpenAI con forma inesperada");
    const { finish_reason, message } = r.data.choices[0];
    if (message.refusal) throw new ErrorIa("OpenAI rechazó el pedido");
    if (finish_reason !== "stop") throw new ErrorIa(`OpenAI terminó con ${finish_reason}`);
    const texto = message.content?.trim();
    if (!texto) throw new ErrorIa("OpenAI devolvió contenido vacío");
    return texto;
  }

  return {
    nombre: "openai",
    async interpretarPedido(texto, contactos) {
      const salida = await completar(SISTEMA_INTERPRETAR, mensajeInterpretar(texto, contactos), {
        response_format: {
          type: "json_schema",
          json_schema: { name: "interpretacion_pedido", strict: true, schema: JSON_SCHEMA_INTERPRETACION },
        },
      });
      return esquemaInterpretacion.parse(parsearJsonDelModelo(salida));
    },
    async redactarExplicacion(pedido) {
      return completar(SISTEMA_REDACTAR, mensajeRedactar(pedido), {});
    },
  };
}
