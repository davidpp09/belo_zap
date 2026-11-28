// Shadow del texto: cada número que escribe la IA tiene que estar entre los calculados por código.
import { normalizar } from "@/lib/escudo/texto";

export const LARGO_MAX_TEXTO = 800;

const RACHA_NUMERICA = /\d(?:[\d.,]*\d)?/g;
const FORMATO_ES = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;
const PEGADO_A_ID = /[\p{L}_*$#@/-]$/u;

const PROHIBIDO = [
  /rendimient/, /rentabilidad/, /ganancia/, /\bvas a ganar\b/, /\bganaras\b/, /\bintereses\b/,
  /va a (subir|bajar)/, /\b(subira|bajara)\b/, /conviene esperar/, /predic/, /garantiz/,
  /\bya (se )?(converti|convirti|envie|envio|transferi|transfirio|movi|movio)/,
  // El cambio no se presenta como costo: nada de "de más", "pérdida" ni "ahorro" en el cambio.
  /\bde mas\b/, /\bpagarias\b/, /perdid/, /\bperder\b/, /\bpierd/,
  /ahorr\w*[^.]{0,30}\b(en|con|al) (el |la )?(cambio|conversion|convertir)\b/,
  /\b(cambio|conversion|convertir)[^.]{0,30}\bahorr\w* (dinero|plata|usd|colt|\d)/,
];

// Tono: se le habla a la persona ("Recibiste…", "te propongo…"), nunca de ella en tercera persona.
const TERCERA_PERSONA = [
  /\bla propuesta (distribuye|propone|reparte|asigna|sugiere)\b/, /\b(se )?propone\b/,
  /\bel usuario\b/, /\bla usuaria\b/, /\bla persona\b/, /\bel cliente\b/, /\bla clienta\b/,
  /\bsu (cobro|cuenta|dinero|saldo|tarjeta|envio|pago)\b/, /\bsus (reglas|gastos|ahorros|impuestos)\b/,
];
const SEGUNDA_PERSONA = /\b(te|tu|tus|ti|contigo|recibiste|aprobaste|pediste|enviaste|tenes|tienes|queres|quieres|podes|puedes)\b/;

function tonoValido(n: string): boolean {
  return SEGUNDA_PERSONA.test(n) && !TERCERA_PERSONA.some((r) => r.test(n));
}

/** Números del texto en centésimos (USD 1.200 → 120000; 25 % → 2500). NaN si no se puede leer. */
export function extraerNumeros(texto: string): number[] {
  const numeros: number[] = [];
  for (const m of texto.matchAll(RACHA_NUMERICA)) {
    const antes = texto.slice(0, m.index ?? 0);
    if (PEGADO_A_ID.test(antes)) continue; // mov_041, ****8812, $marta2
    const f = m[0].match(FORMATO_ES);
    if (!f) {
      numeros.push(Number.NaN);
      continue;
    }
    const enteros = Number(f[1].replace(/\./g, ""));
    const decimales = f[2] ? Number(f[2].padEnd(2, "0")) : 0;
    numeros.push(enteros * 100 + decimales);
  }
  return numeros;
}

export type ValidacionTexto = { ok: true } | { ok: false; motivo: string };

/** @param permitidos valores en centésimos que el texto puede mencionar */
export function validarTextoIa(texto: string, permitidos: number[]): ValidacionTexto {
  const limpio = texto.trim();
  if (!limpio) return { ok: false, motivo: "texto vacío" };
  if (limpio.length > LARGO_MAX_TEXTO) return { ok: false, motivo: "texto demasiado largo" };

  const n = normalizar(limpio);
  if (PROHIBIDO.some((r) => r.test(n))) return { ok: false, motivo: "promete rendimientos, predice el mercado, presenta el cambio como costo o dice que ya movió dinero" };

  const ok = new Set(permitidos);
  for (const m of limpio.matchAll(RACHA_NUMERICA)) {
    if (PEGADO_A_ID.test(limpio.slice(0, m.index ?? 0))) continue;
    const [valor] = extraerNumeros(m[0]);
    if (Number.isNaN(valor)) return { ok: false, motivo: `número ilegible: ${m[0]}` };
    if (!ok.has(valor)) return { ok: false, motivo: `número no calculado: ${m[0]}` };
  }
  if (!tonoValido(n)) return { ok: false, motivo: "no le habla a la persona en segunda persona" };
  return { ok: true };
}
