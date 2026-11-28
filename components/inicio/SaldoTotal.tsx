import type { Saldo, Saldos } from "@/lib/contrato";
import { formatearColt, formatearUsd } from "@/lib/dinero/formato";
import { FilaLista } from "@/components/ui/FilaLista";
import { Monto } from "@/components/ui/Monto";

const nombres: Record<Saldo["moneda"], string> = {
  USDC: "Dólares digitales",
  COLt: "Pesos colombianos",
};

function montoDeSaldo(saldo: Saldo): string {
  return saldo.moneda === "USDC"
    ? formatearUsd(saldo.disponible)
    : formatearColt(saldo.disponible);
}

export function SaldoTotal({ saldos }: { saldos: Saldos }) {
  return (
    <section aria-labelledby="titulo-saldo" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 id="titulo-saldo" className="text-sm text-texto-suave">
          Saldo total
        </h1>
        <Monto moneda="USD" valor={saldos.totalEnUsd} aproximado />
      </div>

      <ul className="divide-y divide-borde rounded-panel bg-superficie px-5">
        {saldos.saldos.map((saldo) => (
          <FilaLista
            key={saldo.moneda}
            titulo={nombres[saldo.moneda]}
            detalle={saldo.moneda}
            valor={montoDeSaldo(saldo)}
          />
        ))}
      </ul>
    </section>
  );
}
