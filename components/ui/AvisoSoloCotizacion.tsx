import { PlugZap } from "lucide-react";
import type { OrigenPrecio } from "@/lib/contrato";

const CIERRE = "En esta demo no ejecutamos operaciones: la plata no se mueve.";

function textoSegun(origen?: OrigenPrecio): string {
  if (origen === "real") return `Estás conectado a tu cuenta de Belo y la cotización es real. ${CIERRE}`;
  if (origen === "simulada") {
    return `Estás conectado a tu cuenta de Belo, pero Belo no pudo cotizar esta operación y la cotización es simulada. ${CIERRE}`;
  }
  return `Estás conectado a tu cuenta de Belo. ${CIERRE}`;
}

// En modo conectado la app lee y cotiza con Belo, pero nunca confirma: en vez de "Aprobar" va esta nota.
export function AvisoSoloCotizacion({ origen }: { origen?: OrigenPrecio }) {
  return (
    <p
      role="note"
      className="flex items-start gap-3 rounded-control border border-borde px-4 py-3 text-sm text-texto-suave"
    >
      <PlugZap size={20} strokeWidth={1.5} aria-hidden className="shrink-0 text-menta" />
      <span>{textoSegun(origen)}</span>
    </p>
  );
}
