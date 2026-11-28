// Textos de Metas, deterministas: solo usan números ya calculados. No prometen ni predicen nada.
import type { Centavos, EstadoMeta, PatronesFlujo } from "@/lib/contrato";
import { formatearUsd as usd } from "@/lib/dinero/formato";

export interface DatosTextoMeta {
  nombre: string;
  monto: Centavos;
  apartado: Centavos;
  falta: Centavos;
  aportePorCobro: Centavos;
  alcanzable: boolean;
  estado: EstadoMeta;
  fechaLimite: string;
  patrones: PatronesFlujo;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "2027-06-30" → "30 jun 2027". */
export function fechaCorta(d: string): string {
  const [a, m, dia] = d.split("-");
  return `${Number(dia)} ${MESES[Number(m) - 1]} ${a}`;
}

export function explicarMeta(d: DatosTextoMeta): string {
  const meta = `«${d.nombre}»`;
  if (d.estado === "cancelada") {
    return `Cancelaste la meta ${meta}. Lo apartado (${usd(d.apartado)}) sigue en USDC en tu cuenta de Belo Zap (simulada).`;
  }
  if (d.estado === "cumplida") {
    return `Llegaste a tu meta ${meta}: tienes ${usd(d.apartado)} apartados en USDC. Puedes ver cuánto llegaría por Pix antes de decidir; nada se mueve sin tu aprobación.`;
  }

  const partes = [`Llevas ${usd(d.apartado)} de ${usd(d.monto)} para ${meta}; faltan ${usd(d.falta)}.`];
  const hasta = fechaCorta(d.fechaLimite);
  if (d.patrones.historialCorto) {
    partes.push(`Todavía hay poco historial, así que lo repartí por meses: te propongo apartar ${usd(d.aportePorCobro)} de cada cobro hasta el ${hasta}.`);
  } else {
    const cobros = String(d.patrones.cobrosPorMes).replace(".", ",");
    partes.push(`Con el promedio de tus cobros (${cobros} al mes), te propongo apartar ${usd(d.aportePorCobro)} de cada cobro hasta el ${hasta}.`);
    partes.push(d.alcanzable
      ? "Con tu ingreso y tu gasto promedio de los últimos meses, el plan cabe en tu presupuesto. Es un cálculo, no una promesa."
      : "Con tu ingreso y tu gasto promedio de los últimos meses no alcanzaría para esa fecha: puedes mover la fecha o el monto.");
  }
  if (d.estado === "atrasada") partes.push("Vas por debajo del ritmo para llegar a tiempo.");
  return partes.join(" ");
}
