import { ArrowUpRight, Calculator, Hand, Lock, MessageSquareText, type LucideIcon } from "lucide-react";
import { ZapMascota } from "@/components/marca/ZapMascota";

const principios: { icono: LucideIcon; titulo: string; detalle: string }[] = [
  { icono: MessageSquareText, titulo: "La IA explica", detalle: "Redacta en lenguaje simple, a partir de números ya calculados." },
  { icono: Calculator, titulo: "Las reglas deciden", detalle: "Cada monto sale de código, en centavos exactos." },
  { icono: Lock, titulo: "Los montos los escribe Belo", detalle: "La cotización y la aprobación final son de Belo." },
  { icono: Hand, titulo: "Nada sin tu aprobación", detalle: "Sin tu código, la plata no se mueve." },
];

export function Cierre() {
  return (
    <section aria-labelledby="cierre-titulo" className="relative border-t border-borde">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-16 px-5 py-28 md:px-10">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-[1fr_auto]">
          <div className="flex max-w-[44rem] flex-col gap-6">
            <h2 id="cierre-titulo" className="text-4xl leading-[1.05] font-bold tracking-tight text-balance text-texto md:text-6xl">
              La plata entra a Belo. <span className="text-menta">Con Zap, se queda.</span>
            </h2>
            <p className="text-lg leading-relaxed text-texto-suave md:text-xl">
              Hoy muchas billeteras son un pasamanos: entra el pago y en horas ya salió. Zap le da a cada
              persona una razón para quedarse: su plata ordenada, protegida y con un propósito.
            </p>
          </div>

          <div className="flex items-end gap-4">
            <div className="flex flex-col">
              <p className="flex flex-col gap-1 text-4xl leading-none font-bold tracking-tight text-menta md:text-5xl">
                <span>Ordenada.</span>
                <span>Protegida.</span>
                <span>Con un propósito.</span>
              </p>
              <p className="mt-4 max-w-[18rem] text-base text-texto-suave">
                Así queda cada cobro con Zap, según las reglas de cada persona.
              </p>
            </div>
            <div className="pz-flota hidden w-28 sm:block">
              <ZapMascota className="h-auto w-full" />
            </div>
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-x-10 gap-y-8 border-t border-borde pt-12 sm:grid-cols-2 lg:grid-cols-4">
          {principios.map(({ icono: Icono, titulo, detalle }) => (
            <li key={titulo} className="flex flex-col gap-2">
              <Icono size={22} strokeWidth={1.5} aria-hidden className="text-menta" />
              <p className="text-base font-bold text-texto">{titulo}</p>
              <p className="text-sm leading-relaxed text-texto-suave">{detalle}</p>
            </li>
          ))}
        </ul>

        <a
          href="/"
          className="inline-flex h-13 w-fit items-center gap-2 rounded-full bg-menta px-6 text-base font-medium text-fondo transition-transform duration-150 active:scale-[0.98]"
        >
          Probar la app
          <ArrowUpRight size={18} strokeWidth={2} aria-hidden />
        </a>
      </div>
    </section>
  );
}
