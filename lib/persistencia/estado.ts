// Estado completo de la app, serializable. Lo leído de localStorage es dato no confiable.
import reglasDefault from "@/data/reglas.default.json";
import type { PasoTraza, PropuestaReparto, Reglas, RevisionEscudo } from "@/lib/contrato";
import { validarReglas } from "@/lib/dinero/reglas";
import { type SnapshotBelo, snapshotBeloVacio } from "@/lib/mcp/belo/snapshot";
import type { CotizacionConversion, CotizacionEnvio, LinkAprobacion, SolicitudBelo } from "@/lib/mcp/tipos";
import type { Almacen } from "./almacen";

export { CLAVE_ESTADO } from "./almacen";

/** Resultado de la primera ejecución con una llave (aprobar en Belo Zap → pedir y confirmar en Belo). */
export interface Ejecucion {
  operacionId: string;
  llave: string;
  estado: "esperando_aprobacion" | "confirmada" | "fallida" | "desconocida";
  intentos: number;
  detalle?: string;
  transaccionId?: string;      // id en Belo, para revalidar sin pedir otra vez
  aprobacion?: LinkAprobacion; // link de aprobación de Belo
  cotizacion?: SolicitudBelo & Partial<CotizacionEnvio>; // la cotización confirmada (envíos: recibe, débito, comisión)
}

export interface FalloEnCola {
  operacionId: string;
  llave: string;
  estado: "fallida" | "desconocida";
  motivo: string;
}

/** La meta guardada (Metas). Lo apartado es la suma de `aportes`, uno por propuesta confirmada. */
export interface MetaGuardada {
  id: string;
  nombre: string;
  monto: number;
  fechaLimite: string;
  creada: string;
  cancelada: boolean;
  aportes: Record<string, number>; // id de propuesta → centavos apartados
  plan?: { cobrosPorMes: number; historialCorto: boolean; cobrosPlaneados: number }; // fijado al crear la meta
}

export interface EstadoApp {
  version: 2;
  reglas: Reglas;
  propuestas: Record<string, PropuestaReparto>;
  propuestasCompletadas: string[]; // propuestas cuyo texto final ya está (IA o plantilla)
  revisiones: Record<string, RevisionEscudo>;
  revisionesCompletadas: string[]; // revisiones del escudo cuyo texto final ya está (IA o plantilla)
  ejecuciones: Record<string, Ejecucion>; // por llave de idempotencia
  colaFallos: FalloEnCola[];
  trazas: Record<string, PasoTraza[]>;
  belo: SnapshotBelo; // simulación del MCP de Belo: transacciones, cotizaciones, códigos, tarjeta
  cotizaciones: Record<string, CotizacionConversion>; // última cotización de Belo de cada propuesta (vence a los 65 s)
  contador: number;   // para IDs legibles: prop_001, esc_002…
  meta?: MetaGuardada; // Metas: opcional, así el estado guardado antes sigue sirviendo
}

export function estadoInicial(): EstadoApp {
  return {
    version: 2,
    reglas: { ...reglasDefault },
    propuestas: {},
    propuestasCompletadas: [],
    revisiones: {},
    revisionesCompletadas: [],
    ejecuciones: {},
    colaFallos: [],
    trazas: {},
    belo: snapshotBeloVacio(),
    cotizaciones: {},
    contador: 0,
  };
}

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const listaDeTextos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const objeto = (v: unknown) => (esObjeto(v) ? v : {});

function reglasSeguras(r: unknown): Reglas {
  try {
    validarReglas(r as Reglas);
    return r as Reglas;
  } catch {
    return { ...reglasDefault };
  }
}

function beloSeguro(b: unknown): SnapshotBelo {
  if (!esObjeto(b)) return snapshotBeloVacio();
  return {
    transacciones: Array.isArray(b.transacciones) ? b.transacciones : [],
    cotizaciones: objeto(b.cotizaciones),
    codigos: objeto(b.codigos),
    tarjetaCongelada: b.tarjetaCongelada === true,
    contador: Number.isSafeInteger(b.contador) ? (b.contador as number) : 0,
    ...(Number.isSafeInteger(b.precio) && (b.precio as number) > 0 ? { precio: b.precio as number } : {}),
  } as SnapshotBelo;
}

function metaSegura(m: unknown): MetaGuardada | undefined {
  if (!esObjeto(m) || typeof m.id !== "string" || typeof m.nombre !== "string" || !Number.isSafeInteger(m.monto)) return undefined;
  if (typeof m.fechaLimite !== "string" || typeof m.creada !== "string") return undefined;
  const aportes = Object.fromEntries(
    Object.entries(objeto(m.aportes)).filter(([, v]) => Number.isSafeInteger(v) && (v as number) >= 0),
  ) as Record<string, number>;
  const p = objeto(m.plan);
  const plan = typeof p.cobrosPorMes === "number" && Number.isSafeInteger(p.cobrosPlaneados)
    ? { cobrosPorMes: p.cobrosPorMes, historialCorto: p.historialCorto === true, cobrosPlaneados: p.cobrosPlaneados as number } : undefined;
  return { id: m.id, nombre: m.nombre, monto: m.monto as number, fechaLimite: m.fechaLimite, creada: m.creada, cancelada: m.cancelada === true, aportes, ...(plan ? { plan } : {}) };
}

export function cargarEstado(almacen: Almacen): EstadoApp {
  const crudo = almacen.leer();
  if (!crudo) return estadoInicial();
  try {
    const e: unknown = JSON.parse(crudo);
    if (!esObjeto(e) || e.version !== 2) return estadoInicial(); // versiones viejas: se empieza de cero
    return {
      ...estadoInicial(),
      ...e,
      reglas: reglasSeguras(e.reglas),
      colaFallos: Array.isArray(e.colaFallos) ? e.colaFallos : [],
      propuestas: objeto(e.propuestas),
      revisiones: objeto(e.revisiones),
      propuestasCompletadas: listaDeTextos(e.propuestasCompletadas),
      revisionesCompletadas: listaDeTextos(e.revisionesCompletadas),
      ejecuciones: objeto(e.ejecuciones),
      trazas: objeto(e.trazas),
      belo: beloSeguro(e.belo),
      cotizaciones: objeto(e.cotizaciones),
      contador: Number.isSafeInteger(e.contador) ? (e.contador as number) : 0,
      meta: metaSegura(e.meta),
    } as EstadoApp;
  } catch {
    return estadoInicial();
  }
}

export function guardarEstado(almacen: Almacen, estado: EstadoApp): void {
  almacen.escribir(JSON.stringify(estado));
}
