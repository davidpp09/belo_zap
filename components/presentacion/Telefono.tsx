import type { ReactNode } from "react";

// Las pantallas son componentes reales de la app a su ancho real (390 px), reducidos para caber en el marco.
export function Telefono({ pantallas }: { pantallas: ReactNode[] }) {
  return (
    <div className="relative z-[1] h-[56dvh] w-[264px] lg:h-[min(680px,82dvh)] lg:w-[336px] shrink-0 overflow-hidden rounded-[36px] border-[8px] lg:rounded-[44px] border-[#2a2350] bg-fondo shadow-[0_40px_90px_-20px_rgba(8,5,30,0.9)]">
      <div aria-hidden className="absolute top-2.5 left-1/2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-[#2a2350]" />
      <div className="pz-capas h-full">
        {pantallas.map((pantalla, indice) => (
          <div key={indice} className="pz-capa overflow-hidden">
            <div className="w-[390px] origin-top-left scale-[0.636] lg:scale-[0.82] px-5 pt-14 pb-8">{pantalla}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
