import { useId } from "react";

export type GestoZap = "feliz" | "hablando" | "preocupado";

interface Props {
  gesto?: GestoZap;
  saludando?: boolean;
  className?: string;
}

const OJO = "#f7f5ff";
const PUPILA = "#1a1238";
const CUERPO =
  "M114 8C90 16 62 34 44 54C28 72 20 92 22 116C24 146 46 162 72 162C100 162 120 142 120 114C120 90 106 74 98 62C90 48 94 26 114 8Z";

function Boca({ gesto }: { gesto: GestoZap }) {
  if (gesto === "hablando") {
    return <path d="M50 121q7 9 14 0z" fill={PUPILA} stroke={PUPILA} strokeWidth="2" strokeLinejoin="round" />;
  }
  if (gesto === "preocupado") return <ellipse cx="57" cy="124" rx="4" ry="4.8" fill={PUPILA} />;
  return <path d="M49 120q8 7 16 0" fill="none" stroke={PUPILA} strokeWidth="3" strokeLinecap="round" />;
}

function Extremidad({ d, clase }: { d: string; clase?: string }) {
  return (
    <g className={clase}>
      <path d={d} fill="none" stroke="var(--zap-sombra)" strokeWidth="16" strokeLinecap="round" />
      <path d={d} fill="none" stroke="var(--zap-base)" strokeWidth="11" strokeLinecap="round" />
    </g>
  );
}

/**
 * Zap, la mascota de Belo Zap: una gota con la punta curvada a la derecha y las patitas a la izquierda:
 * su silueta dibuja el zigzag de un rayo. Los colores salen de
 * --zap-luz, --zap-base y --zap-sombra, así cada sección lo tiñe sin duplicar el dibujo.
 */
export function ZapMascota({ gesto = "feliz", saludando = false, className = "" }: Props) {
  const gradiente = `zap-cuerpo-${useId()}`;

  return (
    <svg viewBox="0 0 140 190" aria-hidden className={`overflow-visible ${className}`}>
      <defs>
        <radialGradient id={gradiente} cx="45%" cy="58%" r="65%">
          <stop offset="0%" stopColor="var(--zap-luz)" />
          <stop offset="60%" stopColor="var(--zap-base)" />
          <stop offset="100%" stopColor="var(--zap-sombra)" />
        </radialGradient>
      </defs>

      <Extremidad d="M60 154q-3 10-14 18" />
      <Extremidad d="M86 154q-3 10-12 19" />
      <Extremidad d="M25 118q-12 8-14 22" />
      <Extremidad d="M115 104q12-6 16-22" clase={saludando ? "zap-saluda" : undefined} />

      <path d={CUERPO} fill={`url(#${gradiente})`} stroke="var(--zap-sombra)" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M106 16C96 26 92 40 95 52" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
      <ellipse cx="42" cy="104" rx="5" ry="12" fill="#ffffff" opacity="0.22" transform="rotate(18 42 104)" />

      {gesto === "preocupado" && (
        <path d="M30 82l12-4M84 82l-12-4" fill="none" stroke={PUPILA} strokeWidth="3.5" strokeLinecap="round" />
      )}
      <ellipse cx="44" cy="98" rx="11.5" ry="13.5" fill={OJO} />
      <ellipse cx="71" cy="98" rx="11.5" ry="13.5" fill={OJO} />
      <g className="zap-pupilas">
        <circle cx="46" cy="101" r="7.5" fill={PUPILA} />
        <circle cx="73" cy="101" r="7.5" fill={PUPILA} />
        <circle cx="49" cy="97" r="2.8" fill="#ffffff" />
        <circle cx="76" cy="97" r="2.8" fill="#ffffff" />
      </g>
      <Boca gesto={gesto} />
    </svg>
  );
}
