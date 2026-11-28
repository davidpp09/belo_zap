import { useCallback, useState } from "react";
import { obtenerServicio } from "@/lib/servicio/instancia";
import type { ServicioBeloZap } from "@/lib/servicio/servicio";
import { mensajeDeError } from "./useCarga";

export function useAccion() {
  const [enCurso, setEnCurso] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ejecutar = useCallback(
    async <T>(accion: (servicio: ServicioBeloZap) => Promise<T>): Promise<T | undefined> => {
      setEnCurso(true);
      setError(null);
      try {
        return await accion(obtenerServicio());
      } catch (e) {
        setError(mensajeDeError(e));
        return undefined;
      } finally {
        setEnCurso(false);
      }
    },
    [],
  );

  return { ejecutar, enCurso, error };
}
