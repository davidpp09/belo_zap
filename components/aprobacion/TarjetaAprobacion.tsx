import type { ReactNode } from "react";
import type { AprobacionBelo } from "@/lib/contrato";
import { formatearMontoMoneda } from "./formato";

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-texto-suave">{etiqueta}</dt>
      <dd className="min-w-0 truncate text-right text-sm text-texto tabular-nums">{children}</dd>
    </div>
  );
}

// Solo muestra lo que la lógica ya calculó en aprobacionBelo.
export function TarjetaAprobacion({ aprobacion }: { aprobacion: AprobacionBelo }) {
  const comision = aprobacion.comision
    ? formatearMontoMoneda(aprobacion.comision)
    : aprobacion.notaComision;

  return (
    <div className="flex flex-col gap-4 rounded-panel bg-superficie p-5">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-texto-suave">
          {aprobacion.destino ? "Recibe" : "Vas a recibir"}
        </p>
        <p className="text-3xl font-bold text-texto tabular-nums">
          {formatearMontoMoneda(aprobacion.recibe)}
        </p>
      </div>

      <dl className="divide-y divide-borde">
        {aprobacion.destino && <Dato etiqueta="Para">{aprobacion.destino}</Dato>}
        <Dato etiqueta="Se descuenta">{formatearMontoMoneda(aprobacion.descuenta)}</Dato>
        <Dato etiqueta="De">{aprobacion.descuenta.origen}</Dato>
        {aprobacion.precio && <Dato etiqueta="Precio">{aprobacion.precio}</Dato>}
        {comision && <Dato etiqueta="Comisión">{comision}</Dato>}
      </dl>
    </div>
  );
}
