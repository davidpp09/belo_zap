import { Esqueleto } from "@/components/ui/Esqueleto";

export function MetaCargando() {
  return (
    <div aria-busy aria-label="Cargando tu meta" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Esqueleto className="h-6 w-28 rounded-full" />
        <Esqueleto className="h-8 w-56" />
        <Esqueleto className="h-2 w-full rounded-full" />
      </div>
      <Esqueleto className="h-40 w-full rounded-panel" />
    </div>
  );
}
