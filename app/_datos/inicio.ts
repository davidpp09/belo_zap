import type { Movimiento, Saldos } from "@/lib/contrato";
import datos from "@/mocks/inicio.json";

export interface DatosInicio {
  saldos: Saldos;
  movimientos: Movimiento[];
}

// Puente hasta que la lógica tenga obtenerSaldos() y obtenerMovimientos():
// entonces esta función pasa a llamar al servicio y las pantallas no cambian.
export async function leerInicio(): Promise<DatosInicio> {
  return structuredClone(datos) as DatosInicio;
}
