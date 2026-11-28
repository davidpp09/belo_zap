// Junta la lectura de la IA con la del parser por reglas. Ante cualquier duda gana la más estricta:
// monto mayor, destino nuevo y urgencia si alguno la ve. La IA puede endurecer, nunca ablandar.
import type { Centavos } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";
import { aCentesimos } from "@/lib/dinero/porcentaje";
import type { PedidoInterpretado } from "@/lib/escudo/interpretar";
import { hayUrgencia } from "@/lib/escudo/senales";
import type { InterpretacionIa } from "./tipos";

const MONTO_MAXIMO: Centavos = 1_000_000_000; // USD 10 millones: más que eso es un error de lectura

export interface LecturaFinal {
  monto: Centavos | null;
  destino: string;
  destinoConocido: string | null;
  urgencia: boolean;
  fuente: "reglas" | "ia+reglas";
  discrepancias: string[];
}

function montoIa(usd: number | null): Centavos | null {
  if (usd === null) return null;
  try {
    const c = aCentesimos(usd, "El monto de la IA");
    return c > 0 && c <= MONTO_MAXIMO ? c : null;
  } catch {
    return null;
  }
}

const usd = (c: Centavos | null) => (c === null ? "sin monto" : formatearUsd(c));

export function combinarLecturas(
  texto: string,
  parser: PedidoInterpretado,
  ia: InterpretacionIa | null,
  contactos: string[],
): LecturaFinal {
  const urgenciaReglas = hayUrgencia(texto);
  if (!ia) return { ...parser, urgencia: urgenciaReglas, fuente: "reglas", discrepancias: [] };

  const discrepancias: string[] = [];
  const mIa = montoIa(ia.montoUsd);
  let monto = parser.monto ?? mIa;
  if (parser.monto !== null && mIa !== null && parser.monto !== mIa) {
    monto = Math.max(parser.monto, mIa);
    discrepancias.push(`la IA leyó ${usd(mIa)} y las reglas ${usd(parser.monto)}: se toma el mayor`);
  }

  const parserVioCuentaNueva = parser.destinoConocido === null && parser.destino.startsWith("Cuenta nueva");
  const ultimos4 = ia.cuentaUltimos4 && /^\d{4}$/.test(ia.cuentaUltimos4) ? ia.cuentaUltimos4 : null;
  const contactoIa = ia.destinoTipo === "contacto" && ia.contacto && contactos.includes(ia.contacto) ? ia.contacto : null;
  if (ia.destinoTipo === "contacto" && !contactoIa) discrepancias.push("la IA nombró un contacto sin historial");

  let destino = parser.destino;
  let destinoConocido: string | null = null;
  if (ia.destinoTipo === "cuenta_nueva") {
    destino = ultimos4 ? `Cuenta nueva ****${ultimos4}` : parserVioCuentaNueva ? parser.destino : "Cuenta nueva";
    if (parser.destinoConocido) discrepancias.push("las reglas vieron un contacto y la IA una cuenta nueva: se trata como nueva");
  } else if (!parserVioCuentaNueva) {
    if (parser.destinoConocido && contactoIa && parser.destinoConocido !== contactoIa) {
      discrepancias.push("la IA y las reglas vieron contactos distintos: se trata como destino nuevo");
    } else {
      destinoConocido = parser.destinoConocido ?? contactoIa;
      if (destinoConocido) destino = destinoConocido;
    }
  } else if (contactoIa) {
    discrepancias.push("la IA vio un contacto pero el texto menciona una cuenta nueva: se trata como nueva");
  }

  if (ia.urgencia !== urgenciaReglas) discrepancias.push("la IA y las reglas no coinciden en la urgencia: se toma con urgencia");
  return { monto, destino, destinoConocido, urgencia: urgenciaReglas || ia.urgencia, fuente: "ia+reglas", discrepancias };
}
