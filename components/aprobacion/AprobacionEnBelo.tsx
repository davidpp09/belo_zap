"use client";

import { Clock, ExternalLink } from "lucide-react";
import type { AprobacionBelo, EstadoOperacion, OperacionAprobable } from "@/lib/contrato";
import { useAprobacionBelo } from "@/app/_hooks/useAprobacionBelo";
import { useCuentaRegresiva } from "@/app/_hooks/useCuentaRegresiva";
import { FormularioCodigo } from "./FormularioCodigo";
import { TarjetaAprobacion } from "./TarjetaAprobacion";
import { formatearRestante } from "./formato";

interface Props {
  operacionId: string;
  estado: EstadoOperacion;
  aprobacion: AprobacionBelo;
  onOperacion: (operacion: OperacionAprobable) => void;
}

export function AprobacionEnBelo({ operacionId, estado, aprobacion, onOperacion }: Props) {
  const { restanteMs, vencido } = useCuentaRegresiva(aprobacion.venceEn);
  const belo = useAprobacionBelo({ operacionId, estado, vencido, onOperacion });
  const procesando = estado === "procesando";

  return (
    <section aria-labelledby="titulo-aprobacion" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 id="titulo-aprobacion" className="text-xl font-bold text-texto">
          {procesando ? "Belo está procesando la operación" : "Aprueba en Belo"}
        </h1>
        <p className="text-sm text-texto-suave">
          {procesando
            ? "Ya aprobaste. Estamos esperando la confirmación de Belo…"
            : "Tu agente te pide aprobar esta operación con el código que te llegó por correo."}
        </p>
      </div>

      <TarjetaAprobacion aprobacion={aprobacion} />

      {!procesando && (
        <>
          <div className="flex items-center justify-between text-sm">
            <span className={`flex items-center gap-2 tabular-nums ${vencido ? "text-alerta" : "text-ambar"}`}>
              <Clock size={20} strokeWidth={1.5} aria-hidden />
              {vencido ? "El link venció" : `El link vence en ${formatearRestante(restanteMs)}`}
            </span>
            <a
              href={aprobacion.link}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-texto-suave underline-offset-4 hover:underline"
            >
              Abrir link
              <ExternalLink size={16} strokeWidth={1.5} aria-hidden />
            </a>
          </div>

          <FormularioCodigo
            codigoDemo={aprobacion.codigoDemo}
            onEnviar={belo.enviarCodigo}
            enviando={belo.enviando}
            error={belo.error}
            deshabilitado={vencido}
          />
        </>
      )}
    </section>
  );
}
