import { useCallback, useEffect, useState } from "react";
import { obtenerServicio } from "@/lib/servicio/instancia";
import type { ServicioBeloZap } from "@/lib/servicio/servicio";

export type Carga<T> =
  | { estado: "cargando" }
  | { estado: "listo"; datos: T }
  | { estado: "error"; mensaje: string };

export function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : "Algo salió mal.";
}

export function useCarga<T>(
  leer: (servicio: ServicioBeloZap) => Promise<T>,
  clave: string,
) {
  const [carga, setCarga] = useState<Carga<T>>({ estado: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setCarga({ estado: "cargando" });

    leer(obtenerServicio())
      .then((datos) => {
        if (vigente) setCarga({ estado: "listo", datos });
      })
      .catch((error: unknown) => {
        if (vigente) setCarga({ estado: "error", mensaje: mensajeDeError(error) });
      });

    return () => {
      vigente = false;
    };
    // `leer` cambia en cada render: la carga se repite solo al cambiar la clave o al reintentar.
  }, [clave, intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  return { carga, reintentar, setCarga };
}
