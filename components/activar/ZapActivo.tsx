import type { Reglas } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";
import { Zap } from "@/components/marca/Zap";
import { Fila } from "@/components/meta/Fila";
import { BotonEnlace } from "@/components/ui/Boton";
import { formatearPorcentaje } from "./formatoReglas";

export function ZapActivo({ reglas }: { reglas: Reglas }) {
  return (
    <section aria-labelledby="titulo-activo" className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-5">
        <Zap estado="tranquilo" className="h-28 w-24" />
        <div className="flex flex-col gap-2">
          <h1 id="titulo-activo" className="text-3xl font-bold tracking-tight text-texto">
            Listo, Zap está activo
          </h1>
          <p className="text-base text-texto-suave">
            La próxima vez que te paguen, te propongo el reparto con estas reglas. Tú lo apruebas.
          </p>
        </div>
      </div>

      <dl className="divide-y divide-borde rounded-panel bg-superficie px-5">
        <Fila etiqueta="Impuestos">{formatearPorcentaje(reglas.impuestosPct)}</Fila>
        <Fila etiqueta="Ahorro">{formatearPorcentaje(reglas.ahorroPct)}</Fila>
        <Fila etiqueta="Gastos fijos del mes">{formatearUsd(reglas.gastosFijosMes)}</Fila>
        <Fila etiqueta="Límite a destinos nuevos">{formatearUsd(reglas.escudoMaxDestinoNuevo)}</Fila>
      </dl>

      <BotonEnlace href="/">Ir al inicio</BotonEnlace>
    </section>
  );
}
