import { PlugZap } from "lucide-react";

// En modo conectado la app lee y cotiza con Belo, pero nunca confirma: en vez de "Aprobar" va esta nota.
export function AvisoSoloCotizacion() {
  return (
    <p
      role="note"
      className="flex items-start gap-3 rounded-control border border-borde px-4 py-3 text-sm text-texto-suave"
    >
      <PlugZap size={20} strokeWidth={1.5} aria-hidden className="shrink-0 text-menta" />
      <span>
        Estás conectado a tu cuenta de Belo: la cotización es real, pero en esta demo no ejecutamos
        operaciones. La plata no se mueve.
      </span>
    </p>
  );
}
