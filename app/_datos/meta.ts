import type { Meta, PatronesFlujo } from "@/lib/contrato";
import type { ServicioBeloZap } from "@/lib/servicio/servicio";

export type DatosMeta =
  | { tipo: "activa"; meta: Meta }
  | { tipo: "sin_meta"; patrones: PatronesFlujo };

export function metaVigente(meta: Meta | null): Meta | null {
  return meta && meta.estado !== "cancelada" ? meta : null;
}

/** Los patrones solo hacen falta para crear una meta: con una activa no se piden. */
export async function leerMeta(servicio: ServicioBeloZap): Promise<DatosMeta> {
  const meta = metaVigente(await servicio.obtenerMeta());
  if (meta) return { tipo: "activa", meta };
  return { tipo: "sin_meta", patrones: await servicio.obtenerPatrones() };
}
