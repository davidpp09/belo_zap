import { useState } from "react";
import type { RevisionEscudo } from "@/lib/contrato";
import { obtenerServicio } from "@/lib/servicio/instancia";
import { useAccion } from "../_hooks/useAccion";

const estadosAntesDeActuar: RevisionEscudo["estado"][] = ["pendiente", "bloqueada"];

function sigueSinActuar(revision: RevisionEscudo): boolean {
  return estadosAntesDeActuar.includes(revision.estado);
}

export function useEscudo() {
  const [revision, setRevision] = useState<RevisionEscudo | null>(null);
  const [redactando, setRedactando] = useState(false);
  const [congelada, setCongelada] = useState(false);
  const revisar = useAccion();
  const aprobar = useAccion();
  const rechazar = useAccion();
  const congelar = useAccion();

  // La IA puede endurecer la decisión (pendiente → bloqueada), nunca ablandarla. Si la persona
  // ya aprobó o rechazó, su acción manda y el texto que llega tarde se ignora.
  function completarTexto(id: string) {
    setRedactando(true);
    obtenerServicio()
      .completarRevision(id)
      .then((completa) => {
        setRevision((actual) =>
          actual?.id === id && sigueSinActuar(actual) && sigueSinActuar(completa)
            ? completa
            : actual,
        );
      })
      .catch(() => {})
      .finally(() => setRedactando(false));
  }

  async function revisarPedido(texto: string) {
    const nueva = await revisar.ejecutar((servicio) => servicio.revisarEnvio(texto));
    if (!nueva) return;
    setRevision(nueva);
    completarTexto(nueva.id);
  }

  async function aprobarEnvio(actual: RevisionEscudo) {
    const nueva = await aprobar.ejecutar((servicio) =>
      servicio.aprobarEnvio(actual.id, actual.llaveIdempotencia),
    );
    if (nueva) setRevision(nueva);
  }

  async function rechazarEnvio(actual: RevisionEscudo) {
    const nueva = await rechazar.ejecutar((servicio) => servicio.rechazarEnvio(actual.id));
    if (nueva) setRevision(nueva);
  }

  async function congelarTarjeta() {
    const resultado = await congelar.ejecutar((servicio) => servicio.congelarTarjeta());
    if (resultado) setCongelada(resultado.congelada);
  }

  return {
    revision,
    redactando,
    congelada,
    revisarPedido,
    aprobarEnvio,
    rechazarEnvio,
    congelarTarjeta,
    empezarDeNuevo: () => setRevision(null),
    acciones: { revisar, aprobar, rechazar, congelar },
  };
}
