import { TriangleAlert } from "lucide-react";
import type { RevisionEscudo } from "@/lib/contrato";

export function ListaSenales({ senales }: { senales: RevisionEscudo["senales"] }) {
  if (senales.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2">
      {senales.map((senal) => (
        <li key={senal.tipo} className="flex gap-3 text-sm text-texto">
          <TriangleAlert size={20} strokeWidth={1.5} aria-hidden className="shrink-0 text-alerta" />
          {senal.detalle}
        </li>
      ))}
    </ul>
  );
}
