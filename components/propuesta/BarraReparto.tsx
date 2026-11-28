import type { Centavos } from "@/lib/contrato";
import type { Segmento } from "./segmentos";

interface Props {
  segmentos: Segmento[];
  total: Centavos;
}

// El ancho es solo presentación: ningún número de la barra se muestra al usuario.
export function BarraReparto({ segmentos, total }: Props) {
  return (
    <div aria-hidden className="flex h-3 w-full gap-1 overflow-hidden rounded-full">
      {segmentos.map((segmento) => (
        <div
          key={segmento.clave}
          className={`h-full rounded-full ${segmento.color}`}
          style={{ width: `${(segmento.monto / total) * 100}%` }}
        />
      ))}
    </div>
  );
}
