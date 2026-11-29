"use client";

import { useParams } from "next/navigation";
import type { PropuestaReparto } from "@/lib/contrato";
import type { ServicioBeloZap } from "@/lib/servicio/servicio";
import { AprobacionEnBelo } from "@/components/aprobacion/AprobacionEnBelo";
import { aprobacionEnCurso } from "@/components/aprobacion/aprobacionEnCurso";
import { AccionesPropuesta } from "@/components/propuesta/AccionesPropuesta";
import { DetallePropuesta } from "@/components/propuesta/DetallePropuesta";
import { PropuestaCargando } from "@/components/propuesta/PropuestaCargando";
import { ResultadoPropuesta } from "@/components/propuesta/ResultadoPropuesta";
import { Encabezado } from "@/components/ui/Encabezado";
import { EstadoError } from "@/components/ui/EstadoError";
import { useAccion } from "@/app/_hooks/useAccion";
import { useCarga } from "@/app/_hooks/useCarga";
import { useModo } from "@/app/_hooks/useModo";
import { useTextoIa } from "./useTextoIa";

async function leerPropuesta(servicio: ServicioBeloZap, id: string): Promise<PropuestaReparto> {
  const propuesta = await servicio.obtenerPropuesta(id);
  if (!propuesta) throw new Error("No encontramos esta propuesta. Puede que la demo se haya reiniciado.");
  return propuesta;
}

export default function Propuesta() {
  const { id } = useParams<{ id: string }>();
  const { carga, reintentar, setCarga } = useCarga((servicio) => leerPropuesta(servicio, id), id);
  const aprobacion = useAccion();
  const rechazo = useAccion();
  const revalidacion = useAccion();
  const redactando = useTextoIa(carga, setCarga);
  const modo = useModo();

  async function actualizar(
    accion: ReturnType<typeof useAccion>,
    operacion: (servicio: ServicioBeloZap) => Promise<PropuestaReparto>,
  ) {
    const nueva = await accion.ejecutar(operacion);
    if (nueva) setCarga({ estado: "listo", datos: nueva });
  }

  const enBelo = carga.estado === "listo" ? aprobacionEnCurso(carga.datos) : null;

  return (
    <main className="flex flex-col gap-8 px-5 pt-4 pb-8">
      <Encabezado />

      {carga.estado === "cargando" && <PropuestaCargando />}
      {carga.estado === "error" && (
        <EstadoError mensaje={carga.mensaje} onReintentar={reintentar} />
      )}

      {carga.estado === "listo" && enBelo && (
        <AprobacionEnBelo
          operacionId={carga.datos.id}
          estado={carga.datos.estado}
          aprobacion={enBelo}
          onOperacion={(operacion) => {
            if (operacion.tipo === "propuesta") setCarga({ estado: "listo", datos: operacion.propuesta });
          }}
        />
      )}

      {carga.estado === "listo" && !enBelo && (
        <>
          <DetallePropuesta propuesta={carga.datos} redactando={redactando} />

          {carga.datos.estado === "pendiente" ? (
            <AccionesPropuesta
              onAprobar={() =>
                actualizar(aprobacion, (servicio) =>
                  servicio.aprobar(carga.datos.id, carga.datos.llaveIdempotencia),
                )
              }
              onRechazar={() =>
                actualizar(rechazo, (servicio) => servicio.rechazar(carga.datos.id))
              }
              aprobando={aprobacion.enCurso}
              rechazando={rechazo.enCurso}
              error={aprobacion.error ?? rechazo.error}
              modo={modo}
              origen={carga.datos.origenCotizacion}
            />
          ) : (
            <ResultadoPropuesta
              propuesta={carga.datos}
              onRevalidar={() =>
                actualizar(revalidacion, (servicio) => servicio.revalidar(carga.datos.id))
              }
              revalidando={revalidacion.enCurso}
            />
          )}
        </>
      )}
    </main>
  );
}
