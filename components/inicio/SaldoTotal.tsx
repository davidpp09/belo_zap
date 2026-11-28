import type { Saldo, Saldos } from "@/lib/contrato";
import { formatearMoneda } from "@/lib/dinero/formato";
import { FilaLista } from "@/components/ui/FilaLista";
import { Monto } from "@/components/ui/Monto";

const nombres: Record<Saldo["moneda"], string> = {
  USDC: "Dólares digitales",
  USDT: "Dólares digitales",
  COLt: "Pesos colombianos",
  MEXt: "Pesos mexicanos",
  ARGt: "Pesos argentinos",
  CHLt: "Pesos chilenos",
  BRAt: "Reales brasileños",
  BOLt: "Bolivianos",
  PERt: "Soles peruanos",
};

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
            valor={formatearMoneda(saldo.disponible, saldo.moneda)}
          />
        ))}
      </ul>
    </section>
  );
}
