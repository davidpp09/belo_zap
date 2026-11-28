import type { Centavos } from "@/lib/contrato";
import { anchoDeAvance } from "./formato";

export function BarraAvance({ apartado, monto }: { apartado: Centavos; monto: Centavos }) {
  return (
    <div aria-hidden className="h-2 w-full overflow-hidden rounded-full bg-borde">
      <div
        className="h-full rounded-full bg-reparto-meta transition-[width] duration-300 ease-out"
        style={{ width: `${anchoDeAvance(apartado, monto)}%` }}
      />
    </div>
  );
}
