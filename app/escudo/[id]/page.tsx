"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import type { RevisionEscudo } from "@/lib/contrato";
import type { ServicioBeloZap } from "@/lib/servicio/servicio";
import { AprobacionEnBelo } from "@/components/aprobacion/AprobacionEnBelo";
import { aprobacionEnCurso } from "@/components/aprobacion/aprobacionEnCurso";
import { AlertaEscudo } from "@/components/escudo/AlertaEscudo";
import { EnvioPendiente } from "@/components/escudo/EnvioPendiente";
import { ResultadoEnvio } from "@/components/escudo/ResultadoEnvio";
import { NavInferior } from "@/components/inicio/NavInferior";
import { Encabezado } from "@/components/ui/Encabezado";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EstadoError } from "@/components/ui/EstadoError";
import { useAccion } from "../../_hooks/useAccion";
import { useCarga } from "../../_hooks/useCarga";
import { useModo } from "../../_hooks/useModo";
import { useRevisionIa } from "./useRevisionIa";

async function leerRevision(servicio: ServicioBeloZap, id: string): Promise<RevisionEscudo> {
  const revision = await servicio.obtenerRevision(id);
  if (!revision) throw new Error("No encontramos este envío. Puede que la demo se haya reiniciado.");
  return revision;
}

export default function Escudo() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { carga, reintentar, setCarga } = useCarga((servicio) => leerRevision(servicio, id), id);
  const redactando = useRevisionIa(carga, setCarga);
  const modo = useModo();
  const [congelada, setCongelada] = useState(false);
  const aprobacion = useAccion();
  const rechazo = useAccion();
  const congelado = useAccion();

  async function actualizar(
    accion: ReturnType<typeof useAccion>,
    operacion: (servicio: ServicioBeloZap) => Promise<RevisionEscudo>,
  ) {
    const nueva = await accion.ejecutar(operacion);
    if (nueva) setCarga({ estado: "listo", datos: nueva });
  }

  async function congelarTarjeta() {
    const resultado = await congelado.ejecutar((servicio) => servicio.congelarTarjeta());
    if (resultado) setCongelada(resultado.congelada);
  }

  const enBelo = carga.estado === "listo" ? aprobacionEnCurso(carga.datos) : null;

  return (
    <>
      <main className="flex flex-col gap-8 px-5 pt-4 pb-8">
        <Encabezado volverA="/enviar" />

        {carga.estado === "cargando" && <Esqueleto className="h-80 w-full rounded-panel" />}
        {carga.estado === "error" && (
          <EstadoError mensaje={carga.mensaje} onReintentar={reintentar} />
        )}

        {carga.estado === "listo" && carga.datos.estado === "bloqueada" && (
          <AlertaEscudo
            revision={carga.datos}
            redactando={redactando}
            onCongelar={congelarTarjeta}
            congelando={congelado.enCurso}
            congelada={congelada}
            onFuiYo={() => router.push("/enviar")}
          />
        )}

        {carga.estado === "listo" && carga.datos.estado === "pendiente" && (
          <EnvioPendiente
            revision={carga.datos}
            redactando={redactando}
            onAprobar={() =>
              actualizar(aprobacion, (servicio) =>
                servicio.aprobarEnvio(carga.datos.id, carga.datos.llaveIdempotencia),
              )
            }
            onRechazar={() =>
              actualizar(rechazo, (servicio) => servicio.rechazarEnvio(carga.datos.id))
            }
            aprobando={aprobacion.enCurso}
            rechazando={rechazo.enCurso}
            error={aprobacion.error ?? rechazo.error}
            soloCotizacion={modo?.modo === "real"}
          />
        )}

        {carga.estado === "listo" && enBelo && (
          <AprobacionEnBelo
            operacionId={carga.datos.id}
            estado={carga.datos.estado}
            aprobacion={enBelo}
            onOperacion={(operacion) => {
              if (operacion.tipo === "envio") setCarga({ estado: "listo", datos: operacion.revision });
            }}
          />
        )}

        {carga.estado === "listo" &&
          !enBelo &&
          carga.datos.estado !== "bloqueada" &&
          carga.datos.estado !== "pendiente" && <ResultadoEnvio revision={carga.datos} />}
      </main>
      <NavInferior activa="Enviar" />
    </>
  );
}
