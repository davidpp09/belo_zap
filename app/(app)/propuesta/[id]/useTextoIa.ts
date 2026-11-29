import { useEffect, useState } from "react";
import type { PropuestaReparto } from "@/lib/contrato";
import { obtenerServicio } from "@/lib/servicio/instancia";
import type { Carga } from "@/app/_hooks/useCarga";

type Actualizar = (cambio: (actual: Carga<PropuestaReparto>) => Carga<PropuestaReparto>) => void;

// Pide el texto final de la IA sin bloquear la tarjeta. Si la persona ya actuó
// (la propuesta dejó de estar pendiente), el texto que llega tarde se ignora.
export function useTextoIa(carga: Carga<PropuestaReparto>, actualizar: Actualizar) {
  const [redactando, setRedactando] = useState(false);
  const idPendiente =
    carga.estado === "listo" && carga.datos.estado === "pendiente" ? carga.datos.id : null;

  useEffect(() => {
    if (!idPendiente) return;
    let vigente = true;
    setRedactando(true);

    obtenerServicio()
      .completarPropuesta(idPendiente)
      .then((completa) => {
        if (!vigente || completa.estado !== "pendiente") return;
        actualizar((actual) =>
          actual.estado === "listo" && actual.datos.id === completa.id && actual.datos.estado === "pendiente"
            ? { estado: "listo", datos: { ...actual.datos, explicacion: completa.explicacion } }
            : actual,
        );
      })
      .catch(() => {})
      .finally(() => {
        if (vigente) setRedactando(false);
      });

    return () => {
      vigente = false;
    };
  }, [idPendiente, actualizar]);

  return redactando && idPendiente !== null;
}
