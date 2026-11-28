// Una sola instancia del servicio por pestaña (singleton), con estado en localStorage.
import { crearIaRemota } from "@/lib/ia/cliente";
import { almacenLocalStorage } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

let instancia: ServicioBeloZap | null = null;

export function obtenerServicio(): ServicioBeloZap {
  if (!instancia) {
    const storage = typeof window !== "undefined" ? window.localStorage : undefined;
    // En el navegador la IA se usa vía /api/ia/* (las keys solo viven en el servidor).
    const ia = typeof window !== "undefined" ? crearIaRemota() : undefined;
    instancia = new ServicioBeloZap({ almacen: almacenLocalStorage(storage), ia });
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
