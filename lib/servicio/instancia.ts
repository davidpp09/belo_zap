// Una sola instancia del servicio por pestaña (singleton), con estado en localStorage.
import { almacenLocalStorage } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

let instancia: ServicioBeloZap | null = null;

export function obtenerServicio(): ServicioBeloZap {
  if (!instancia) {
    const storage = typeof window !== "undefined" ? window.localStorage : undefined;
    instancia = new ServicioBeloZap({ almacen: almacenLocalStorage(storage) });
  }
  return instancia;
}

/** Para "reiniciar la demo": borra el estado guardado y crea un servicio limpio. */
export function reiniciarServicio(): ServicioBeloZap {
  const storage = typeof window !== "undefined" ? window.localStorage : undefined;
  almacenLocalStorage(storage).borrar();
  instancia = null;
  return obtenerServicio();
}
