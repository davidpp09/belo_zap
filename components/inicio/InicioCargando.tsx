import { Esqueleto } from "@/components/ui/Esqueleto";

export function InicioCargando() {
  return (
    <div aria-busy aria-label="Cargando tu cuenta" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Esqueleto className="h-4 w-24" />
        <Esqueleto className="h-12 w-56" />
      </div>
      <Esqueleto className="h-36 w-full rounded-panel" />
    </div>
  );
}
