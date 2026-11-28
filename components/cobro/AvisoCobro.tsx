import { Info, TriangleAlert } from "lucide-react";
import type { ResultadoCobro } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";

export type CobroSinPropuesta = Exclude<ResultadoCobro, { tipo: "propuesta" }>;

const estilos = {
  sin_propuesta: {
    titulo: "Sin reparto esta vez",
    icono: Info,
    clase: "border-borde text-texto-suave",
  },
  escalado: {
    titulo: "Necesito que lo revises",
    icono: TriangleAlert,
    clase: "border-ambar/40 text-ambar",
  },
} as const;

export function AvisoCobro({ resultado }: { resultado: CobroSinPropuesta }) {
  const { titulo, icono: Icono, clase } = estilos[resultado.tipo];

  return (
    <section
      role={resultado.tipo === "escalado" ? "alert" : "status"}
      className={`flex flex-col gap-3 rounded-panel border bg-superficie p-5 ${clase}`}
    >
      <div className="flex items-center gap-2">
        <Icono size={20} strokeWidth={1.5} aria-hidden />
        <h2 className="text-base font-medium">{titulo}</h2>
      </div>

      <p className="text-sm text-texto-suave">
        Cobro de {formatearUsd(resultado.cobro.monto)} de {resultado.cobro.contraparte}
      </p>
      <p className="text-sm text-texto">{resultado.explicacion}</p>

      {resultado.tipo === "escalado" && (
        <ul className="flex flex-col gap-2 text-sm text-texto">
          {resultado.senales.map((senal) => (
            <li key={senal.tipo} className="rounded-control bg-fondo px-3 py-2">
              {senal.detalle}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
