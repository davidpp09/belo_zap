import type { Meta } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";
import { Monto } from "@/components/ui/Monto";
import { BarraAvance } from "./BarraAvance";
import { EvidenciaResumida } from "./EvidenciaResumida";
import { EstadoMetaChip } from "./EstadoMetaChip";
import { Fila } from "./Fila";
import { formatearFecha } from "./formato";

export function ProgresoMeta({ meta }: { meta: Meta }) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <EstadoMetaChip estado={meta.estado} />
        <h1 className="break-words text-xl font-bold text-texto">{meta.nombre}</h1>
        <div className="flex flex-col gap-1">
          <Monto moneda="USDC" valor={meta.apartado} tamano="mediano" tono="menta" />
          <p className="text-sm text-texto-suave">apartados de tu meta de {formatearUsd(meta.monto)}</p>
        </div>
        <BarraAvance apartado={meta.apartado} monto={meta.monto} />
      </div>

      <dl className="divide-y divide-borde rounded-panel bg-superficie px-5">
        <Fila etiqueta="Falta">{formatearUsd(meta.falta)}</Fila>
        <Fila etiqueta="Para el">{formatearFecha(meta.fechaLimite)}</Fila>
        {meta.estado !== "cumplida" && (
          <Fila etiqueta="Se aparta de cada cobro">{formatearUsd(meta.aportePorCobro)}</Fila>
        )}
      </dl>

      <div className="flex flex-col gap-3 rounded-panel bg-superficie p-5">
        <p className="text-sm text-texto">{meta.explicacion}</p>
        <EvidenciaResumida ids={meta.evidencia} />
      </div>

      <p className="text-center text-xs text-texto-suave">
        Lo apartado vive en una subcuenta simulada de Belo Zap, en USDC. Cada aporte se aprueba con el
        reparto del cobro.
      </p>
    </section>
  );
}
