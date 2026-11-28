import type { Movimiento } from "@/lib/contrato";
import { Monto } from "@/components/ui/Monto";

export function CobroRecibido({ cobro }: { cobro: Movimiento }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm text-texto-suave">Entró un cobro</p>
      <Monto moneda="USD" valor={cobro.monto} />
      <p className="truncate text-sm text-texto-suave">de {cobro.contraparte}</p>
    </div>
  );
}
