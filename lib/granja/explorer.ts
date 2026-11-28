// Explorer: lee movimientos y devuelve hallazgos con evidencia (IDs). No decide nada.
import type { Centavos, Movimiento } from "@/lib/contrato";
import type { ContactoBelo } from "@/lib/mcp/tipos";

export interface HallazgoCobro {
  cobro: Movimiento;
  cubiertoMes: Centavos; // USD ya convertidos en el mes del cobro
  evidencia: string[];
}

export interface HallazgoDestino {
  destino: string;
  destinoConHistorial: boolean;
  evidencia: string[];
}

const mes = (fecha: string) => fecha.slice(0, 7);

export function explorarCobro(cobroId: string, movimientos: Movimiento[]): HallazgoCobro {
  const cobro = movimientos.find((m) => m.id === cobroId);
  if (!cobro || cobro.tipo !== "cobro") throw new Error(`No encontré el cobro ${cobroId}`);
  const conversiones = movimientos.filter((m) => m.tipo === "conversion" && mes(m.fecha) === mes(cobro.fecha));
  return {
    cobro: { ...cobro },
    cubiertoMes: conversiones.reduce((s, m) => s + m.monto, 0),
    evidencia: [cobro.id, ...conversiones.map((m) => m.id)],
  };
}

/**
 * Destinos conocidos. Con la agenda real (belo_list_contacts): el contacto tiene que estar ahí Y tener envíos
 * previos en belo_list_transactions. Sin agenda: cualquier destino al que ya se le envió.
 */
export function contactosConHistorial(movimientos: Movimiento[], agenda?: Pick<ContactoBelo, "destino">[]): string[] {
  const conEnvios = new Set(movimientos.filter((m) => m.tipo === "envio").map((m) => m.contraparte));
  if (!agenda) return [...conEnvios];
  return agenda.map((c) => c.destino).filter((d) => conEnvios.has(d));
}

export function explorarDestino(destino: string, movimientos: Movimiento[]): HallazgoDestino {
  const previos = movimientos.filter((m) => m.tipo === "envio" && m.contraparte === destino);
  return { destino, destinoConHistorial: previos.length > 0, evidencia: previos.map((m) => m.id) };
}
