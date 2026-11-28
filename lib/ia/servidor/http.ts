// POST JSON con timeout. Los errores nunca incluyen la respuesta cruda ni los headers (donde va la key).
import { ErrorIa } from "../errores";

export const TIMEOUT_IA_MS = 8000;

export interface OpcionesHttp {
  apiKey: string;
  modelo?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export async function postJson(
  fetchFn: typeof fetch,
  url: string,
  headers: Record<string, string>,
  body: unknown,
  timeoutMs = TIMEOUT_IA_MS,
): Promise<unknown> {
  const res = await fetchFn(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new ErrorIa(`HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new ErrorIa("respuesta no es JSON");
  }
}

/** Parsea el JSON que devolvió el modelo como texto. */
export function parsearJsonDelModelo(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErrorIa("el modelo no devolvió JSON válido");
  }
}
