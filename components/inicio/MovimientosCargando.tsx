import { Esqueleto } from "@/components/ui/Esqueleto";

const FILAS = 5;

export function MovimientosCargando() {
  return (
    <div aria-hidden className="flex flex-col gap-8">
      <Esqueleto className="h-[118px] w-full rounded-panel" />
      <div className="flex flex-col gap-2">
        <Esqueleto className="h-6 w-32" />
        {Array.from({ length: FILAS }, (_, fila) => (
          <Esqueleto key={fila} className="h-[69px] w-full" />
        ))}
      </div>
    </div>
  );
}
