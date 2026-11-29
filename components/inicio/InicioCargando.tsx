import type { ModoConexion } from "@/lib/contrato";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { EtiquetaModo } from "./EtiquetaModo";

// Mismas alturas que el saldo y, si el modo ya llegó, la etiqueta real: al llegar los datos, nada de abajo se mueve.
export function InicioCargando({ modo }: { modo: ModoConexion | null }) {
  return (
    <div aria-busy aria-label="Cargando tu cuenta" className="flex flex-col gap-8">
      {modo ? <EtiquetaModo modo={modo} /> : <Esqueleto className="h-7 w-44 rounded-full" />}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <Esqueleto className="h-5 w-24" />
          <Esqueleto className="h-12 w-56" />
        </div>
        <Esqueleto className="h-[153px] w-full rounded-panel" />
      </div>
    </div>
  );
}
