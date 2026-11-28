// Estado completo de la app, serializable. Lo leído de localStorage es dato no confiable.
import reglasDefault from "@/data/reglas.default.json";
import type { Movimiento, PasoTraza, PropuestaReparto, Reglas, RevisionEscudo } from "@/lib/contrato";
import { validarReglas } from "@/lib/dinero/reglas";
import type { ResultadoEnvio, ResultadoRamp } from "@/lib/mcp/tipos";
import type { Almacen } from "./almacen";

export { CLAVE_ESTADO } from "./almacen";

export interface Ejecucion {
  operacionId: string;
  llave: string;
  estado: "confirmada" | "fallida" | "desconocida";
  intentos: number;
  detalle?: string;
}

export interface FalloEnCola {
  operacionId: string;
  llave: string;
  estado: "fallida" | "desconocida";
  motivo: string;
}

export interface EstadoApp {
  version: 1;
  reglas: Reglas;
  movimientosNuevos: Movimiento[]; // los que se suman a data/ durante la sesión
  propuestas: Record<string, PropuestaReparto>;
  propuestasCompletadas: string[]; // propuestas cuyo texto final ya está (IA o plantilla)
  revisiones: Record<string, RevisionEscudo>;
  revisionesCompletadas: string[]; // revisiones del escudo cuyo texto final ya está (IA o plantilla)
  ejecuciones: Record<string, Ejecucion>; // por llave de idempotencia
  colaFallos: FalloEnCola[];
  trazas: Record<string, PasoTraza[]>;
  rampHechas: Record<string, ResultadoRamp>; // conversiones del MCP simulado, por llave
  enviosHechos: Record<string, ResultadoEnvio>; // envíos del MCP simulado, por llave
  tarjetaCongelada: boolean;
  contador: number; // para IDs legibles: mov_041, prop_001…
}

export function estadoInicial(): EstadoApp {
  return {
    version: 1,
    reglas: { ...reglasDefault },
    movimientosNuevos: [],
    propuestas: {},
    propuestasCompletadas: [],
    revisiones: {},
    revisionesCompletadas: [],
    ejecuciones: {},
    colaFallos: [],
    trazas: {},
    rampHechas: {},
    enviosHechos: {},
    tarjetaCongelada: false,
    contador: 0,
  };
}

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const listaDeTextos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function reglasSeguras(r: unknown): Reglas {
  try {
    validarReglas(r as Reglas);
    return r as Reglas;
  } catch {
    return { ...reglasDefault };
  }
}

export function cargarEstado(almacen: Almacen): EstadoApp {
  const crudo = almacen.leer();
  if (!crudo) return estadoInicial();
  try {
    const e: unknown = JSON.parse(crudo);
    if (!esObjeto(e) || e.version !== 1) return estadoInicial();
    const base = estadoInicial();
    return {
      ...base,
      ...e,
      reglas: reglasSeguras(e.reglas),
      movimientosNuevos: Array.isArray(e.movimientosNuevos) ? e.movimientosNuevos : [],
      colaFallos: Array.isArray(e.colaFallos) ? e.colaFallos : [],
      propuestas: esObjeto(e.propuestas) ? e.propuestas : {},
      revisiones: esObjeto(e.revisiones) ? e.revisiones : {},
      propuestasCompletadas: listaDeTextos(e.propuestasCompletadas),
      revisionesCompletadas: listaDeTextos(e.revisionesCompletadas),
      ejecuciones: esObjeto(e.ejecuciones) ? e.ejecuciones : {},
      trazas: esObjeto(e.trazas) ? e.trazas : {},
      rampHechas: esObjeto(e.rampHechas) ? e.rampHechas : {},
      enviosHechos: esObjeto(e.enviosHechos) ? e.enviosHechos : {},
      tarjetaCongelada: e.tarjetaCongelada === true,
      contador: Number.isSafeInteger(e.contador) ? (e.contador as number) : 0,
    } as EstadoApp;
  } catch {
    return estadoInicial();
  }
}

export function guardarEstado(almacen: Almacen, estado: EstadoApp): void {
  almacen.escribir(JSON.stringify(estado));
}
