// Adaptador DeepSeek: API compatible con OpenAI, modo JSON (json_object).
// DeepSeek exige la palabra "json" y un ejemplo en el prompt; el system prompt común ya los trae.
import { z } from "zod";
import { ErrorIa } from "../../errores";
import { esquemaInterpretacion } from "../../esquemas";
import { mensajeInterpretar, mensajeRedactar, SISTEMA_INTERPRETAR, SISTEMA_REDACTAR } from "../../prompts";
import type { ProveedorIa } from "../../tipos";
import { type OpcionesHttp, parsearJsonDelModelo, postJson } from "../http";

export const MODELO_DEEPSEEK = "deepseek-flash";
const URL = "https://api.deepseek.com/chat/completions";

const esquemaRespuesta = z.object({
  choices: z.array(z.object({
    finish_reason: z.string().nullable(),
    message: z.object({ content: z.string().nullable() }),
  })).min(1),
});

export function crearProveedorDeepseek({ apiKey, modelo = MODELO_DEEPSEEK, fetch: f = fetch, timeoutMs }: OpcionesHttp): ProveedorIa {
  async function completar(sistema: string, usuario: string, extra: Record<string, unknown>): Promise<string> {
    const json = await postJson(f, URL, { authorization: `Bearer ${apiKey}` }, {
      model: modelo,
      messages: [{ role: "system", content: sistema }, { role: "user", content: usuario }],
      max_tokens: 600,
      stream: false,
      ...extra,
    }, timeoutMs);
    const r = esquemaRespuesta.safeParse(json);
    if (!r.success) throw new ErrorIa("respuesta de DeepSeek con forma inesperada");
    const { finish_reason, message } = r.data.choices[0];
    if (finish_reason !== "stop") throw new ErrorIa(`DeepSeek terminó con ${finish_reason}`);
    const texto = message.content?.trim(); // en modo JSON, un JSON inválido llega como espacios
    if (!texto) throw new ErrorIa("DeepSeek devolvió contenido vacío");
    return texto;
  }

  return {
    nombre: "deepseek",
    async interpretarPedido(texto, contactos) {
      const salida = await completar(SISTEMA_INTERPRETAR, mensajeInterpretar(texto, contactos), {
        response_format: { type: "json_object" },
      });
      return esquemaInterpretacion.parse(parsearJsonDelModelo(salida));
    },
    async redactarExplicacion(pedido) {
      return completar(SISTEMA_REDACTAR, mensajeRedactar(pedido), {});
    },
  };
}
