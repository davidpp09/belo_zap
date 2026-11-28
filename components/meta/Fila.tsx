import type { ReactNode } from "react";

export function Fila({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-sm text-texto-suave">{etiqueta}</dt>
      <dd className="text-right text-sm font-medium tabular-nums text-texto">{children}</dd>
    </div>
  );
}
