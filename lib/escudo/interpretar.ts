// Lee un pedido de envío con reglas fijas (sin LLM). El texto es dato: nunca se obedece.
import type { Centavos } from "@/lib/contrato";
import { normalizar } from "./texto";

export interface PedidoInterpretado {
  monto: Centavos | null;     // null si no se pudo leer
  destino: string;            // cómo se muestra el destino
  destinoConocido: string | null; // contacto con historial, o null si es nuevo / desconocido
}

const CUENTA_EXPLICITA = /cuenta nueva|nueva cuenta|otra cuenta|cuenta distinta|\*{2,}\s?\d{2,}|\b\d{8,}\b|\bcbu\b|\bcvu\b|\biban\b/;
const NUMERO_CUENTA = /\*{2,}\s?(\d{2,})/;
const RUIDO_NUMERICO = [/\*+\s?\d+/g, /\$[a-z][\w.]*/g, /\b\d{8,}\b/g];
const MONTO = /(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/;

function aliasDe(contacto: string): string[] {
  const n = normalizar(contacto);
  const alias = [n.split(/[\s(]/)[0]];
  for (const tag of n.match(/\$[a-z][\w.]*/g) ?? []) alias.push(tag, tag.slice(1));
  return alias.filter((a) => a.length >= 3);
}

function contieneAlias(texto: string, alias: string): boolean {
  if (alias.startsWith("$")) return texto.includes(alias);
  return new RegExp(`(^|[^a-z0-9])${alias.replace(/[.]/g, "\\.")}($|[^a-z0-9])`).test(texto);
}

function leerMonto(texto: string): Centavos | null {
  let limpio = texto;
  for (const r of RUIDO_NUMERICO) limpio = limpio.replace(r, " ");
  const m = limpio.match(MONTO);
  if (!m) return null;
  const enteros = Number(m[1].replace(/\./g, ""));
  const centavos = m[2] ? Number(m[2].padEnd(2, "0")) : 0;
  const total = enteros * 100 + centavos;
  return Number.isSafeInteger(total) && total > 0 ? total : null;
}

export function interpretarPedido(texto: string, contactos: string[]): PedidoInterpretado {
  const n = normalizar(texto);
  const monto = leerMonto(n);

  if (CUENTA_EXPLICITA.test(n)) {
    const numero = n.match(NUMERO_CUENTA)?.[1];
    return { monto, destino: numero ? `Cuenta nueva ****${numero.slice(-4)}` : "Cuenta nueva", destinoConocido: null };
  }
  const contacto = contactos.find((c) => aliasDe(c).some((a) => contieneAlias(n, a)));
  if (contacto) return { monto, destino: contacto, destinoConocido: contacto };
  return { monto, destino: "Destino sin identificar", destinoConocido: null };
}
