// ¿La meta va a tiempo? Se compara lo apartado con lo esperado en línea recta desde que se creó hasta la fecha.
import type { Centavos, EstadoMeta } from "@/lib/contrato";
import { dividirPiso } from "@/lib/dinero/centavos";
import { diasEntre } from "./fechas";

export interface EntradaProgreso {
  monto: Centavos;
  apartado: Centavos;
  creada: string;
  fechaLimite: string;
  hoy: string;
}

export function estadoDeMeta({ monto, apartado, creada, fechaLimite, hoy }: EntradaProgreso): Exclude<EstadoMeta, "cancelada"> {
  if (apartado >= monto) return "cumplida";
  const total = Math.max(diasEntre(creada, fechaLimite), 1);
  const pasados = Math.min(Math.max(diasEntre(creada, hoy), 0), total);
  const esperado = dividirPiso(monto * pasados, total);
  return apartado >= esperado ? "a_tiempo" : "atrasada";
}
