import Link from "next/link";
import { ChevronRight, Target } from "lucide-react";
import type { Meta } from "@/lib/contrato";
import { formatearMoneda, formatearUsd } from "@/lib/dinero/formato";
import { BarraAvance } from "@/components/meta/BarraAvance";
import { BotonEnlace } from "@/components/ui/Boton";

export function TarjetaMeta({ meta }: { meta: Meta | null }) {
  if (!meta) {
    return (
      <section aria-labelledby="titulo-meta" className="flex flex-col gap-4 rounded-panel border border-borde p-5">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-meta" className="flex items-center gap-2 text-base font-bold text-texto">
            <Target size={18} strokeWidth={1.5} aria-hidden className="text-menta" />
            Ponle fecha a algo que quieres
          </h2>
          <p className="text-sm text-texto-suave">
            Belo Zap mira cuánto cobras y gastas, y te propone apartar un poco de cada cobro.
          </p>
        </div>
        <BotonEnlace href="/meta" variante="secundario">
          Crear una meta
        </BotonEnlace>
      </section>
    );
  }

  return (
    <Link
      href="/meta"
      className="flex flex-col gap-3 rounded-panel border border-borde p-5 transition-colors hover:bg-superficie"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-base font-bold text-texto">
          <Target size={18} strokeWidth={1.5} aria-hidden className="shrink-0 text-menta" />
          <span className="truncate">{meta.nombre}</span>
        </p>
        <ChevronRight size={18} strokeWidth={1.5} aria-hidden className="shrink-0 text-texto-suave" />
      </div>
      <BarraAvance apartado={meta.apartado} monto={meta.monto} />
      <p className="text-sm tabular-nums text-texto-suave">
        {formatearMoneda(meta.apartado, "USDC")} de {formatearUsd(meta.monto)}
      </p>
    </Link>
  );
}
