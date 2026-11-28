import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CreditCard, type LucideIcon } from "lucide-react";
import type { Movimiento } from "@/lib/contrato";
import { formatearColt, formatearUsd } from "@/lib/dinero/formato";
import { FilaLista } from "@/components/ui/FilaLista";
import { fechaCorta } from "@/components/ui/fechaCorta";

const tipos: Record<Movimiento["tipo"], { etiqueta: string; icono: LucideIcon }> = {
  cobro: { etiqueta: "Cobro", icono: ArrowDownLeft },
  envio: { etiqueta: "Envío", icono: ArrowUpRight },
  conversion: { etiqueta: "Conversión", icono: ArrowLeftRight },
  pago_tarjeta: { etiqueta: "Tarjeta", icono: CreditCard },
};

function montoConSigno(movimiento: Movimiento): string {
  const monto = movimiento.moneda === "COLt"
    ? formatearColt(movimiento.monto)
    : formatearUsd(movimiento.monto);
  return movimiento.tipo === "cobro" ? `+ ${monto}` : `− ${monto}`;
}

function FilaMovimiento({ movimiento }: { movimiento: Movimiento }) {
  const { etiqueta, icono: Icono } = tipos[movimiento.tipo];
  const esCobro = movimiento.tipo === "cobro";

  return (
    <FilaLista
      marcador={
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-superficie text-texto-suave">
          <Icono size={20} strokeWidth={1.5} aria-hidden />
        </span>
      }
      titulo={movimiento.contraparte}
      detalle={`${etiqueta} · ${fechaCorta(movimiento.fecha)}`}
      valor={
        <span className={esCobro ? "text-menta" : undefined}>
          {montoConSigno(movimiento)}
        </span>
      }
    />
  );
}

export function ListaMovimientos({ movimientos }: { movimientos: Movimiento[] }) {
  return (
    <section aria-labelledby="titulo-movimientos" className="flex flex-col gap-2">
      <h2 id="titulo-movimientos" className="text-base font-medium text-texto">
        Movimientos
      </h2>

      {movimientos.length === 0 ? (
        <p className="py-4 text-sm text-texto-suave">Todavía no hay movimientos.</p>
      ) : (
        <ul className="divide-y divide-borde">
          {movimientos.map((movimiento) => (
            <FilaMovimiento key={movimiento.id} movimiento={movimiento} />
          ))}
        </ul>
      )}
    </section>
  );
}
