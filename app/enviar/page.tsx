"use client";

import { AlertaEscudo } from "@/components/escudo/AlertaEscudo";
import { CajaPedido } from "@/components/escudo/CajaPedido";
import { EnvioPendiente } from "@/components/escudo/EnvioPendiente";
import { ResultadoEnvio } from "@/components/escudo/ResultadoEnvio";
import { NavInferior } from "@/components/inicio/NavInferior";
import { Encabezado } from "@/components/ui/Encabezado";
import { useEscudo } from "./useEscudo";

export default function Enviar() {
  const escudo = useEscudo();
  const { revision, acciones } = escudo;

  return (
    <>
      <main className="flex flex-col gap-8 px-5 pt-4 pb-8">
        <Encabezado />

        {!revision && (
          <CajaPedido
            onRevisar={escudo.revisarPedido}
            revisando={acciones.revisar.enCurso}
            error={acciones.revisar.error}
          />
        )}

        {revision?.estado === "bloqueada" && (
          <AlertaEscudo
            revision={revision}
            redactando={escudo.redactando}
            onCongelar={escudo.congelarTarjeta}
            congelando={acciones.congelar.enCurso}
            congelada={escudo.congelada}
            onFuiYo={escudo.empezarDeNuevo}
          />
        )}

        {revision?.estado === "pendiente" && (
          <EnvioPendiente
            revision={revision}
            redactando={escudo.redactando}
            onAprobar={() => escudo.aprobarEnvio(revision)}
            onRechazar={() => escudo.rechazarEnvio(revision)}
            aprobando={acciones.aprobar.enCurso}
            rechazando={acciones.rechazar.enCurso}
            error={acciones.aprobar.error ?? acciones.rechazar.error}
          />
        )}

        {revision && revision.estado !== "bloqueada" && revision.estado !== "pendiente" && (
          <ResultadoEnvio revision={revision} />
        )}
      </main>
      <NavInferior activa="Enviar" />
    </>
  );
}
