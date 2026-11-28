// Shadow: recalcula cada cifra del Explorer contra la fuente, por su cuenta.
import type { Movimiento } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";
import type { Senal } from "@/lib/escudo/senales";
import type { HallazgoCobro } from "./explorer";

export type Verificacion = { ok: true } | { ok: false; senales: Senal[] };

const discrepancia = (detalle: string): Senal => ({ tipo: "cifra_no_coincide", detalle });

export function verificarCobro(h: HallazgoCobro, fuente: Movimiento[]): Verificacion {
  const senales: Senal[] = [];
  const real = fuente.find((m) => m.id === h.cobro.id);

  if (!real || real.tipo !== "cobro") {
    senales.push(discrepancia(`El cobro ${h.cobro.id} no existe en la fuente.`));
  } else {
    if (real.monto !== h.cobro.monto || real.moneda !== h.cobro.moneda) {
      senales.push(discrepancia(
        `El Explorer leyó ${formatearUsd(h.cobro.monto)} pero la fuente dice ${formatearUsd(real.monto)} (${real.id}).`,
      ));
    }
    const mes = real.fecha.slice(0, 7);
    let cubierto = 0;
    for (const m of fuente) if (m.tipo === "conversion" && m.fecha.startsWith(mes)) cubierto += m.monto;
    if (cubierto !== h.cubiertoMes) {
      senales.push(discrepancia(
        `Lo convertido este mes no coincide: ${formatearUsd(h.cubiertoMes)} vs ${formatearUsd(cubierto)} en la fuente.`,
      ));
    }
  }
  const ids = new Set(fuente.map((m) => m.id));
  const inventados = h.evidencia.filter((id) => !ids.has(id));
  if (inventados.length > 0) senales.push(discrepancia(`Evidencia que no existe en la fuente: ${inventados.join(", ")}.`));

  return senales.length === 0 ? { ok: true } : { ok: false, senales };
}
