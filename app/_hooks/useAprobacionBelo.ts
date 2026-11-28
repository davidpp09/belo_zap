import { useEffect, useRef, useState } from "react";
import type { EstadoOperacion, OperacionAprobable } from "@/lib/contrato";
import { obtenerServicio } from "@/lib/servicio/instancia";
import { useAccion } from "./useAccion";

const ESPERA_ENTRE_CONSULTAS_MS = 1500;

interface Opciones {
  operacionId: string;
  estado: EstadoOperacion;
  vencido: boolean;
  onOperacion: (operacion: OperacionAprobable) => void;
}

// Sigue el flujo de Belo: código del correo → procesando → consulta hasta confirmada, fallida o cancelada.
export function useAprobacionBelo({ operacionId, estado, vencido, onOperacion }: Opciones) {
  const envioCodigo = useAccion();
  const [consultas, setConsultas] = useState(0);
  // En ref: la cuenta regresiva re-renderiza cada segundo y no debe reiniciar la espera entre consultas.
  const avisar = useRef(onOperacion);
  avisar.current = onOperacion;

  useEffect(() => {
    const debeConsultar = estado === "procesando" || (estado === "esperando_aprobacion" && vencido);
    if (!debeConsultar) return;

    let vigente = true;
    const temporizador = setTimeout(() => {
      obtenerServicio()
        .consultarOperacion(operacionId)
        .then((operacion) => {
          if (!vigente) return;
          avisar.current(operacion);
          setConsultas((n) => n + 1);
        })
        .catch(() => {
          if (vigente) setConsultas((n) => n + 1);
        });
    }, ESPERA_ENTRE_CONSULTAS_MS);

    return () => {
      vigente = false;
      clearTimeout(temporizador);
    };
  }, [operacionId, estado, vencido, consultas]);

  async function enviarCodigo(codigo: string) {
    const operacion = await envioCodigo.ejecutar((servicio) =>
      servicio.aprobarConCodigo(operacionId, codigo),
    );
    if (operacion) avisar.current(operacion);
  }

  return { enviarCodigo, enviando: envioCodigo.enCurso, error: envioCodigo.error };
}
