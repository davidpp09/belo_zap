import type { PropuestaReparto } from "@/lib/contrato";
import { TextoIa } from "@/components/ui/TextoIa";
import { BarraReparto } from "./BarraReparto";
import { CobroRecibido } from "./CobroRecibido";
import { Evidencia } from "./Evidencia";
import { FilasReparto } from "./FilasReparto";
import { segmentosDe } from "./segmentos";

interface Props {
  propuesta: PropuestaReparto;
  redactando: boolean;
}

export function DetallePropuesta({ propuesta, redactando }: Props) {
  const segmentos = segmentosDe(propuesta);
  const pendiente = propuesta.estado === "pendiente";

  return (
    <div className="flex flex-col gap-8">
      <CobroRecibido cobro={propuesta.cobro} />

      <section aria-labelledby="titulo-reparto" className="flex flex-col gap-4">
        <h1 id="titulo-reparto" className="text-xl font-bold text-texto">
          {pendiente ? "Así te propongo repartirlo" : "El reparto propuesto"}
        </h1>
        <BarraReparto segmentos={segmentos} total={propuesta.cobro.monto} />
        <FilasReparto segmentos={segmentos} />
      </section>

      {pendiente && (
        <section className="flex flex-col gap-3 rounded-panel bg-superficie p-5">
          <h2 className="text-sm font-medium text-texto-suave">Por qué</h2>
          <TextoIa texto={propuesta.explicacion} redactando={redactando} />
          <Evidencia ids={propuesta.evidencia} />
        </section>
      )}
    </div>
  );
}
