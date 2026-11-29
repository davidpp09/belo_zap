import type { CSSProperties } from "react";
import { ZapMascota, type GestoZap } from "./ZapMascota";

export type EstadoZap = "tranquilo" | "pensando" | "alerta";

type Colores = Record<"--zap-luz" | "--zap-base" | "--zap-sombra", string>;

const estilos: Record<EstadoZap, { gesto: GestoZap; colores: Colores; animacion: string; etiqueta: string }> = {
  tranquilo: {
    gesto: "feliz",
    colores: { "--zap-luz": "#9cf5da", "--zap-base": "#35e0b0", "--zap-sombra": "#169b78" },
    animacion: "motion-safe:animate-respirar",
    etiqueta: "Zap, tranquilo",
  },
  pensando: {
    gesto: "hablando",
    colores: { "--zap-luz": "#c9bcff", "--zap-base": "#7b5cff", "--zap-sombra": "#5133cc" },
    animacion: "motion-safe:animate-respirar",
    etiqueta: "Zap, pensando",
  },
  alerta: {
    gesto: "preocupado",
    colores: { "--zap-luz": "#ffb3bf", "--zap-base": "#ff6b81", "--zap-sombra": "#c93a53" },
    animacion: "motion-safe:animate-sacudir",
    etiqueta: "Zap, en alerta",
  },
};

/** El avatar de Zap en la app: la misma mascota de la presentación, con un color y un gesto por estado. */
export function Zap({ estado, className = "h-12 w-12" }: { estado: EstadoZap; className?: string }) {
  const { gesto, colores, animacion, etiqueta } = estilos[estado];

  return (
    <span
      role="img"
      aria-label={etiqueta}
      style={colores as CSSProperties}
      className={`inline-flex shrink-0 ${animacion} ${className}`}
    >
      <ZapMascota gesto={gesto} className="h-full w-full" />
    </span>
  );
}
