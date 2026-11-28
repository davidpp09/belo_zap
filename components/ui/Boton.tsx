import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variante = "primario" | "secundario" | "texto";

const base =
  "inline-flex h-14 w-full items-center justify-center rounded-control " +
  "text-base font-medium transition-colors duration-150 ease-out " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const variantes: Record<Variante, string> = {
  primario: "bg-acento text-white hover:bg-acento/90",
  secundario: "border border-menta/50 text-menta hover:bg-menta/10",
  texto: "text-texto hover:bg-superficie",
};

export function clasesBoton(variante: Variante = "primario"): string {
  return `${base} ${variantes[variante]}`;
}

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  cargando?: boolean;
  textoCargando?: string;
}

export function Boton({
  variante = "primario",
  cargando = false,
  textoCargando = "Un momento…",
  children,
  disabled,
  ...resto
}: PropsBoton) {
  return (
    <button
      type="button"
      className={clasesBoton(variante)}
      disabled={disabled || cargando}
      aria-busy={cargando}
      {...resto}
    >
      {cargando ? textoCargando : children}
    </button>
  );
}

interface PropsEnlace {
  href: string;
  variante?: Variante;
  children: ReactNode;
}

export function BotonEnlace({ href, variante = "primario", children }: PropsEnlace) {
  return (
    <Link href={href} className={clasesBoton(variante)}>
      {children}
    </Link>
  );
}
