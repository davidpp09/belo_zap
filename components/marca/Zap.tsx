import type { CSSProperties } from "react";
import { ZapCabeza, type CaraZap } from "./ZapCabeza";

export type EstadoZap = CaraZap;

type Colores = Record<"--zap-luz" | "--zap-base" | "--zap-sombra" | "--zap-hondo" | "--zap-trazo", string>;

const estilos: Record<EstadoZap, { colores: Colores; animacion: string; etiqueta: string }> = {
  tranquilo: {
    colores: { "--zap-luz": "#6cf7cb", "--zap-base": "#1ac4a5", "--zap-sombra": "#0e8f85", "--zap-hondo": "#0b6e69", "--zap-trazo": "#0a4f52" },
    animacion: "motion-safe:animate-respirar",
    etiqueta: "Zap, tranquilo",
  },
  pensando: {
    colores: { "--zap-luz": "#b89eff", "--zap-base": "#7c5dfa", "--zap-sombra": "#5a38d4", "--zap-hondo": "#4524b3", "--zap-trazo": "#341d80" },
    animacion: "motion-safe:animate-respirar",
    etiqueta: "Zap, pensando",
  },
  alerta: {
    colores: { "--zap-luz": "#ff8ea1", "--zap-base": "#f43f5e", "--zap-sombra": "#d91c47", "--zap-hondo": "#ab1338", "--zap-trazo": "#7a102c" },
    animacion: "motion-safe:animate-sacudir",
    etiqueta: "Zap, en alerta",
  },
};

/** El avatar de Zap en la app: la cabeza con capucha de la mascota, con un color y una cara por estado. */
export function Zap({ estado, className = "h-12 w-12" }: { estado: EstadoZap; className?: string }) {
  const { colores, animacion, etiqueta } = estilos[estado];

  return (
    <span
      role="img"
      aria-label={etiqueta}
      style={colores as CSSProperties}
      className={`inline-flex shrink-0 ${animacion} ${className}`}
    >
      <ZapCabeza cara={estado} className="h-full w-full" />
    </span>
  );
}
