// Adaptador Claude (opción extra): Anthropic SDK con salida estructurada.
import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ErrorIa } from "../../errores";
import { esquemaInterpretacion } from "../../esquemas";
import { mensajeInterpretar, mensajeRedactar, SISTEMA_INTERPRETAR, SISTEMA_REDACTAR } from "../../prompts";
import type { ProveedorIa } from "../../tipos";

export const MODELO_CLAUDE = "claude-haiku-5-5";

interface OpcionesClaude {
  cliente: Pick<Anthropic, "messages">;
  modelo?: string;
}

export function crearProveedorClaude({ cliente, modelo = MODELO_CLAUDE }: OpcionesClaude): ProveedorIa {
  return {
    nombre: "claude",
    async interpretarPedido(texto, contactos) {
      const r = await cliente.messages.parse({
        model: modelo,
        max_tokens: 4000,
        system: SISTEMA_INTERPRETAR,
        messages: [{ role: "user", content: mensajeInterpretar(texto, contactos) }],
        output_config: { effort: "low", format: zodOutputFormat(esquemaInterpretacion) },
      });
      if (r.stop_reason !== "end_turn" || !r.parsed_output) throw new ErrorIa(`Claude terminó con ${r.stop_reason}`);
      return r.parsed_output;
    },
    async redactarExplicacion(pedido) {
      const r = await cliente.messages.create({
        model: modelo,
        max_tokens: 4000,
        system: SISTEMA_REDACTAR,
        messages: [{ role: "user", content: mensajeRedactar(pedido) }],
        output_config: { effort: "low" },
      });
      if (r.stop_reason !== "end_turn") throw new ErrorIa(`Claude terminó con ${r.stop_reason}`);
      const texto = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
      if (!texto) throw new ErrorIa("Claude devolvió contenido vacío");
      return texto;
    },
  };
}
