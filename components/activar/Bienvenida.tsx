import { Hand, ShieldCheck, SplitSquareVertical, type LucideIcon } from "lucide-react";
import { Zap } from "@/components/marca/Zap";
import { Boton } from "@/components/ui/Boton";

const promesas: { icono: LucideIcon; texto: string }[] = [
  { icono: SplitSquareVertical, texto: "Cuando te pagan, te propongo cómo repartir el cobro según tus reglas." },
  { icono: ShieldCheck, texto: "Si alguien te pide plata con prisa o a una cuenta nueva, lo freno y te explico por qué." },
  { icono: Hand, texto: "Nada se mueve sin tu aprobación. Tú decides siempre." },
];

export function Bienvenida({ onEmpezar }: { onEmpezar: () => void }) {
  return (
    <section aria-labelledby="titulo-bienvenida" className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-5">
        <Zap estado="tranquilo" className="h-28 w-24" />
        <div className="flex flex-col gap-2">
          <h1 id="titulo-bienvenida" className="text-3xl font-bold tracking-tight text-texto">
            Hola, soy Zap
          </h1>
          <p className="text-base text-texto-suave">
            Vivo en tu Belo y cuido tu plata contigo. Me activas una vez y yo me adelanto cada vez que pase algo.
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-4">
        {promesas.map(({ icono: Icono, texto }) => (
          <li key={texto} className="flex items-start gap-3 text-sm text-texto">
            <Icono size={20} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0 text-menta" />
            {texto}
          </li>
        ))}
      </ul>

      <Boton onClick={onEmpezar}>Empezar</Boton>
    </section>
  );
}
