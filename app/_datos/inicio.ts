import type { ModoConexion, Movimiento, Saldos } from "@/lib/contrato";
import type { ServicioBeloZap } from "@/lib/servicio/servicio";

const MOVIMIENTOS_EN_INICIO = 5;

export interface DatosInicio {
  saldos: Saldos;
  movimientos: Movimiento[];
  modo: ModoConexion;
}

export async function leerInicio(servicio: ServicioBeloZap): Promise<DatosInicio> {
  const [saldos, movimientos] = await Promise.all([
    servicio.obtenerSaldos(),
    servicio.obtenerMovimientos(MOVIMIENTOS_EN_INICIO),
  ]);
  // Después de leer: si la cuenta real falló y se volvió al simulador, el modo ya lo dice.
  const modo = await servicio.obtenerModo();
  return { saldos, movimientos, modo };
}
