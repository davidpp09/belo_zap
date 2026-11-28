import { Esqueleto } from "@/components/ui/Esqueleto";

export function PropuestaCargando() {
  return (
    <div aria-busy aria-label="Cargando la propuesta" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Esqueleto className="h-4 w-28" />
        <Esqueleto className="h-12 w-48" />
      </div>
      <Esqueleto className="h-3 w-full rounded-full" />
      <Esqueleto className="h-56 w-full rounded-panel" />
    </div>
  );
}
