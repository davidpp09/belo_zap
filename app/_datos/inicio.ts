import type { Meta, ModoConexion, Movimiento, Saldos } from "@/lib/contrato";
import type { ServicioBeloZap } from "@/lib/servicio/servicio";
import { metaVigente } from "./meta";

const MOVIMIENTOS_EN_INICIO = 5;

export interface DatosInicio {
  saldos: Saldos;
  movimientos: Movimiento[];
  modo: ModoConexion;
  meta: Meta | null;
}

export async function leerInicio(servicio: ServicioBeloZap): Promise<DatosInicio> {
  const [saldos, movimientos, meta] = await Promise.all([
    servicio.obtenerSaldos(),
    servicio.obtenerMovimientos(MOVIMIENTOS_EN_INICIO),
    servicio.obtenerMeta(),
  ]);
  // Después de leer: si la cuenta real falló y se volvió al simulador, el modo ya lo dice.
  const modo = await servicio.obtenerModo();
  return { saldos, movimientos, modo, meta: metaVigente(meta) };
}
