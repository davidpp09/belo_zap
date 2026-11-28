// Adaptador OpenAI (por defecto): Responses API con Structured Outputs (text.format json_schema estricto).
// gpt-6-luna con reasoning effort "none" para responder rápido. Alternativa documentada: gpt-6.1-terra
// (IA_MODELO=gpt-6.1-terra), que también acepta effort "none". Verificado en developers.openai.com/api/docs.
import { z } from "zod";
import { ErrorIa } from "../../errores";
import { esquemaInterpretacion, JSON_SCHEMA_INTERPRETACION } from "../../esquemas";
import { mensajeInterpretar, mensajeRedactar, SISTEMA_INTERPRETAR, SISTEMA_REDACTAR } from "../../prompts";
import type { ProveedorIa } from "../../tipos";
import { type OpcionesHttp, parsearJsonDelModelo, postJson } from "../http";

export const MODELO_OPENAI = "gpt-6-luna";
export const MODELO_OPENAI_ALTERNATIVO = "gpt-6.1-terra";
const URL = "https://api.openai.com/v1/responses";

const esquemaRespuesta = z.object({
  status: z.string(),
  error: z.unknown().nullable().optional(),
  output: z.array(z.object({
    type: z.string(),
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
  })),
});

/** Junta los output_text de los mensajes; lanza si hubo rechazo, error o respuesta incompleta. */
function textoDeSalida(json: unknown): string {
  const r = esquemaRespuesta.safeParse(json);
  if (!r.success) throw new ErrorIa("respuesta de OpenAI con forma inesperada");
  if (r.data.error) throw new ErrorIa("OpenAI devolvió un error");
  if (r.data.status !== "completed") throw new ErrorIa(`OpenAI terminó con ${r.data.status}`);
  const partes = r.data.output.filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
  if (partes.some((p) => p.type === "refusal")) throw new ErrorIa("OpenAI rechazó el pedido");
  const texto = partes.filter((p) => p.type === "output_text").map((p) => p.text ?? "").join("").trim();
  if (!texto) throw new ErrorIa("OpenAI devolvió contenido vacío");
  return texto;
}

export function crearProveedorOpenai({ apiKey, modelo = MODELO_OPENAI, fetch: f = fetch, timeoutMs }: OpcionesHttp): ProveedorIa {
  async function responder(sistema: string, usuario: string, extra: Record<string, unknown>): Promise<string> {
    const json = await postJson(f, URL, { authorization: `Bearer ${apiKey}` }, {
      model: modelo,
      input: [{ role: "system", content: sistema }, { role: "user", content: usuario }],
      reasoning: { effort: "none" },
      max_output_tokens: 2000,
      store: false,
      ...extra,
    }, timeoutMs);
    return textoDeSalida(json);
  }

  return {
    nombre: "openai",
    async interpretarPedido(texto, contactos) {
      const salida = await responder(SISTEMA_INTERPRETAR, mensajeInterpretar(texto, contactos), {
        text: { format: { type: "json_schema", name: "interpretacion_pedido", strict: true, schema: JSON_SCHEMA_INTERPRETACION } },
      });
      return esquemaInterpretacion.parse(parsearJsonDelModelo(salida));
    },
    async redactarExplicacion(pedido) {
      return responder(SISTEMA_REDACTAR, mensajeRedactar(pedido), {});
    },
  };
}
