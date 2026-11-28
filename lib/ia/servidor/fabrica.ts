// Elige el proveedor con IA_PROVEEDOR (por defecto openai). Solo corre en el servidor: lee las keys del entorno.
import Anthropic from "@anthropic-ai/sdk";
import type { ProveedorIa } from "../tipos";
import { TIMEOUT_IA_MS } from "./http";
import { crearProveedorClaude } from "./proveedores/claude";
import { crearProveedorDeepseek } from "./proveedores/deepseek";
import { crearProveedorGemini } from "./proveedores/gemini";
import { crearProveedorOpenai } from "./proveedores/openai";

type Entorno = Record<string, string | undefined>;

const key = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

/** Devuelve null si el proveedor no existe o falta su key: la app usa el parser y las plantillas. */
export function crearProveedorDesdeEntorno(env: Entorno = process.env, fetchFn: typeof fetch = fetch): ProveedorIa | null {
  const nombre = (env.IA_PROVEEDOR ?? "openai").trim().toLowerCase() || "openai";
  const modelo = key(env.IA_MODELO) ?? undefined;

  switch (nombre) {
    case "openai": {
      const apiKey = key(env.OPENAI_API_KEY);
      return apiKey ? crearProveedorOpenai({ apiKey, modelo, fetch: fetchFn }) : null;
    }
    case "gemini": {
      const apiKey = key(env.GEMINI_API_KEY);
      return apiKey ? crearProveedorGemini({ apiKey, modelo, fetch: fetchFn }) : null;
    }
    case "deepseek": {
      const apiKey = key(env.DEEPSEEK_API_KEY);
      return apiKey ? crearProveedorDeepseek({ apiKey, modelo, fetch: fetchFn }) : null;
    }
    case "claude": {
      const apiKey = key(env.ANTHROPIC_API_KEY);
      if (!apiKey) return null;
      const cliente = new Anthropic({ apiKey, timeout: TIMEOUT_IA_MS, maxRetries: 1 });
      return crearProveedorClaude({ cliente, modelo });
    }
    default:
      return null;
  }
}

let instancia: ProveedorIa | null | undefined;

/** Una sola instancia por proceso del servidor. */
export function proveedorServidor(): ProveedorIa | null {
  if (instancia === undefined) instancia = crearProveedorDesdeEntorno();
  return instancia;
}
