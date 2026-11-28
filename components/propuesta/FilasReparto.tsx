import { formatearUsd } from "@/lib/dinero/formato";
import { FilaLista } from "@/components/ui/FilaLista";
import type { Segmento } from "./segmentos";

export function FilasReparto({ segmentos }: { segmentos: Segmento[] }) {
  return (
    <ul className="divide-y divide-borde">
      {segmentos.map((segmento) => (
        <FilaLista
          key={segmento.clave}
          marcador={
            <span aria-hidden className={`h-3 w-3 shrink-0 rounded-full ${segmento.color}`} />
          }
          titulo={segmento.etiqueta}
          detalle={segmento.detalle}
          valor={formatearUsd(segmento.monto)}
        />
      ))}
    </ul>
  );
}
