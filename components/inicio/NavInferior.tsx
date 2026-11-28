import Link from "next/link";
import { CreditCard, House, Send, User, type LucideIcon } from "lucide-react";

interface Pestana {
  etiqueta: string;
  icono: LucideIcon;
  href?: string;
}

// Enviar se enlaza cuando exista la caja de pedido; Tarjeta y Perfil quedan inertes en la demo.
const pestanas: Pestana[] = [
  { etiqueta: "Inicio", icono: House, href: "/" },
  { etiqueta: "Enviar", icono: Send },
  { etiqueta: "Tarjeta", icono: CreditCard },
  { etiqueta: "Perfil", icono: User },
];

const clasePestana = "flex flex-1 flex-col items-center gap-1 py-3 text-xs";

export function NavInferior({ activa }: { activa: string }) {
  return (
    <nav
      aria-label="Principal"
      className="sticky bottom-0 mt-auto flex border-t border-borde bg-fondo"
    >
      {pestanas.map(({ etiqueta, icono: Icono, href }) => {
        const contenido = (
          <>
            <Icono size={20} strokeWidth={1.5} aria-hidden />
            {etiqueta}
          </>
        );

        if (!href) {
          return (
            <span key={etiqueta} aria-disabled className={`${clasePestana} text-texto-suave/60`}>
              {contenido}
            </span>
          );
        }

        const esActiva = etiqueta === activa;
        return (
          <Link
            key={etiqueta}
            href={href}
            aria-current={esActiva ? "page" : undefined}
            className={`${clasePestana} ${esActiva ? "text-texto" : "text-texto-suave"}`}
          >
            {contenido}
          </Link>
        );
      })}
    </nav>
  );
}
