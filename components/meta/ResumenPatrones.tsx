import type { PatronesFlujo } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";
import { EvidenciaResumida } from "./EvidenciaResumida";
import { Fila } from "./Fila";
import { formatearDecimal, formatearFecha } from "./formato";

export function ResumenPatrones({ patrones }: { patrones: PatronesFlujo }) {
  return (
    <section aria-labelledby="titulo-patrones" className="flex flex-col gap-3 rounded-panel bg-superficie p-5">
      <div className="flex flex-col gap-1">
        <h2 id="titulo-patrones" className="text-base font-bold text-texto">
          Tu ritmo de cobros y gastos
        </h2>
        <p className="text-xs text-texto-suave">
          Del {formatearFecha(patrones.desde)} al {formatearFecha(patrones.hasta)} · {patrones.dias} días
        </p>
      </div>

      <dl className="divide-y divide-borde">
        <Fila etiqueta="Cobras por mes">{formatearUsd(patrones.ingresoMensual)}</Fila>
        <Fila etiqueta="Gastas por mes">{formatearUsd(patrones.gastoMensual)}</Fila>
        <Fila etiqueta="Cobros por mes">{formatearDecimal(patrones.cobrosPorMes)}</Fila>
      </dl>

      {patrones.historialCorto && (
        <p className="text-xs text-ambar">
          Tienes menos de 60 días de historial: el aporte se reparte por meses hasta la fecha, sin usar
          estos promedios.
        </p>
      )}

      <EvidenciaResumida ids={patrones.evidencia} />
    </section>
  );
}
