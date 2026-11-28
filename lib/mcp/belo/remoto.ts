// Cliente del MCP real visto desde el navegador: todo pasa por /api/belo/* en el servidor local.
// El navegador nunca habla directo con Belo ni ve el token.
import type { ClienteBelo, CotizacionSwap, CotizacionTransfer, RespuestaBalances, TransaccionBelo } from "./tipos";

export const MENSAJE_SIN_OPERAR =
  "En modo conectado no ejecutamos operaciones: la cotización es real, pero la plata no se mueve.";

export interface EstadoConexionBelo {
  activo: boolean;
  conectado: boolean;
}

export interface ConexionBeloReal {
  estado(): Promise<EstadoConexionBelo | null>;
  cliente: ClienteBelo;
  urlConectar: string;
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

async function llamar<T>(f: Fetch, nombre: string, args: object): Promise<T> {
  const respuesta = await f("/api/belo/herramienta", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre, args }),
  });
  const datos = (await respuesta.json().catch(() => ({}))) as { resultado?: T; error?: string };
  if (!respuesta.ok) throw new Error(datos.error ?? "No pudimos conectar con Belo");
  return datos.resultado as T;
}

function sinOperar(): never {
  throw new Error(MENSAJE_SIN_OPERAR);
}

export function crearClienteBeloRemoto(f: Fetch): ClienteBelo {
  return {
    belo_get_balances: () => llamar<RespuestaBalances>(f, "belo_get_balances", {}),
    belo_list_transactions: (p) => llamar(f, "belo_list_transactions", p),
    belo_preview_swap: (p) => llamar<CotizacionSwap>(f, "belo_preview_swap", p),
    belo_preview_transfer: (p) => llamar<CotizacionTransfer>(f, "belo_preview_transfer", p),
    // Los contactos no se piden: no hacen falta para la demo y son datos personales.
    belo_list_contacts: async () => ({ contacts: [] }),
    belo_get_transaction: async (): Promise<TransaccionBelo> => sinOperar(),
    belo_confirm_swap: async (): Promise<TransaccionBelo> => sinOperar(),
    belo_confirm_transfer: async (): Promise<TransaccionBelo> => sinOperar(),
  };
}

/** Pregunta al servidor local si el modo real está activo. En Vercel la ruta da 404: modo simulado. */
async function consultarEstado(f: Fetch): Promise<EstadoConexionBelo | null> {
  try {
    const respuesta = await f("/api/belo/estado");
    return respuesta.ok ? ((await respuesta.json()) as EstadoConexionBelo) : null;
  } catch {
    return null;
  }
}

export function crearConexionBeloRemota(f: Fetch = (url, init) => fetch(url, init)): ConexionBeloReal {
  return {
    estado: () => consultarEstado(f),
    cliente: crearClienteBeloRemoto(f),
    urlConectar: "/api/belo/login",
  };
}
