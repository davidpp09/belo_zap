import { useEffect, useState } from "react";
import type { RevisionEscudo } from "@/lib/contrato";
import { obtenerServicio } from "@/lib/servicio/instancia";
import type { Carga } from "../../_hooks/useCarga";

type Actualizar = (cambio: (actual: Carga<RevisionEscudo>) => Carga<RevisionEscudo>) => void;

const estadosAntesDeActuar: RevisionEscudo["estado"][] = ["pendiente", "bloqueada"];

function sigueSinActuar(revision: RevisionEscudo): boolean {
  return estadosAntesDeActuar.includes(revision.estado);
}

// La IA puede endurecer la decisión (pendiente → bloqueada), nunca ablandarla, así que se adopta
// la revisión completa. Si la persona ya aprobó o rechazó, su acción manda y la respuesta tardía se ignora.
export function useRevisionIa(carga: Carga<RevisionEscudo>, actualizar: Actualizar) {
  const [redactando, setRedactando] = useState(false);
  const idSinActuar =
    carga.estado === "listo" && sigueSinActuar(carga.datos) ? carga.datos.id : null;

  useEffect(() => {
    if (!idSinActuar) return;
    let vigente = true;
    setRedactando(true);

    obtenerServicio()
      .completarRevision(idSinActuar)
      .then((completa) => {
        if (!vigente || !sigueSinActuar(completa)) return;
        actualizar((actual) =>
          actual.estado === "listo" && actual.datos.id === completa.id && sigueSinActuar(actual.datos)
            ? { estado: "listo", datos: completa }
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
  }, [idSinActuar, actualizar]);

  return redactando && idSinActuar !== null;
}
