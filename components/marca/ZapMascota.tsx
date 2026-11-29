import { useId } from "react";
import { BASE, Cabeza, DefsCabeza, HONDO, LUZ, SOMBRA, TRAZO, type CaraZap } from "./ZapCabeza";

export type GestoZap = "feliz" | "hablando" | "preocupado";

interface Props {
  gesto?: GestoZap;
  saludando?: boolean;
  className?: string;
}

const CARA: Record<GestoZap, CaraZap> = { feliz: "tranquilo", hablando: "pensando", preocupado: "alerta" };
const TORSO = "M86 172C80 184 78 214 92 227C106 237 130 237 144 227C158 214 156 184 150 172Z";
const TRAZO_CUERPO = 4.2;

function Destello({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  const c = r * 0.36;
  return (
    <path
      d={`M${x} ${y - r}L${x + c} ${y - c}L${x + r} ${y}L${x + c} ${y + c}L${x} ${y + r}L${x - c} ${y + c}L${x - r} ${y}L${x - c} ${y - c}Z`}
      fill={color}
      opacity="0.85"
    />
  );
}

/** Brazo que saluda: es el que anima la presentación con la clase zap-saluda. */
function BrazoSaludo({ id, saludando }: { id: string; saludando: boolean }) {
  return (
    <g className={saludando ? "zap-saluda" : undefined}>
      <path
        d="M149 186C166 184 181 172 186 155C189 145 179 138 172 146C166 154 160 164 148 168"
        fill={`url(#${id}-cuerpo)`}
        stroke={TRAZO}
        strokeWidth={TRAZO_CUERPO}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="179" cy="151" r="3" fill="#fff" opacity="0.45" />
    </g>
  );
}

function BrazoIzquierdo({ id }: { id: string }) {
  return (
    <path
      d="M85 186C69 190 58 202 57 214C56 223 66 227 73 220C78 214 83 207 90 203"
      fill={`url(#${id}-cuerpo)`}
      stroke={TRAZO}
      strokeWidth={TRAZO_CUERPO}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function Libreta({ id }: { id: string }) {
  return (
    <>
      <g transform="translate(52 172) rotate(-13)">
        <rect x="3" y="5" width="38" height="46" rx="7" fill={TRAZO} opacity="0.32" />
        <rect x="0" y="2" width="38" height="46" rx="7" fill={`url(#${id}-libreta)`} stroke={TRAZO} strokeWidth="3.4" />
        <path d="M8 18H29M8 26H30" stroke="#8b7be8" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M8 34H22" stroke="#a99cf2" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M8 5V-2M15 5V-2M22 5V-2M29 5V-2" stroke={TRAZO} strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="80" cy="210" r="10" fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth={TRAZO_CUERPO} />
      <circle cx="77" cy="207" r="2.6" fill="#fff" opacity="0.4" />
    </>
  );
}

function ManoAlto({ id }: { id: string }) {
  const brazo = "M149 186C165 184 179 175 185 162";
  return (
    <>
      <circle cx="184" cy="158" r="22" fill={BASE} opacity="0.14" />
      <circle cx="184" cy="158" r="17" fill="none" stroke={LUZ} strokeWidth="2.2" strokeDasharray="6 5" opacity="0.75" />
      <path d={brazo} fill="none" stroke={TRAZO} strokeWidth="19" strokeLinecap="round" />
      <path d={brazo} fill="none" stroke={`url(#${id}-cuerpo)`} strokeWidth="11" strokeLinecap="round" />
      <g transform="translate(184 158) rotate(12)">
        <ellipse rx="11.5" ry="13.5" fill={`url(#${id}-palma)`} stroke={TRAZO} strokeWidth="3.8" />
        <path d="M-3.5 -11V-3M1.5 -12V-3M6 -9V-2" stroke={TRAZO} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
        <ellipse cx="-2" cy="4" rx="4.5" ry="3.2" fill="#fff" opacity="0.28" />
      </g>
    </>
  );
}

/**
 * Zap, la mascota de Belo Zap, de cuerpo entero: un personajito con capucha en punta de rayo.
 * Cada gesto trae su cara y su pose: feliz saluda, hablando sostiene su libreta, preocupado levanta
 * la mano para frenar. Los colores salen de --zap-luz, --zap-base, --zap-sombra, --zap-hondo y --zap-trazo.
 */
export function ZapMascota({ gesto = "feliz", saludando = false, className = "" }: Props) {
  const id = `zap-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;

  return (
    <svg viewBox="30 4 192 246" aria-hidden className={`overflow-visible ${className}`}>
      <defs>
        <DefsCabeza id={id} />
        <linearGradient id={`${id}-cuerpo`} x1="20%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={LUZ} />
          <stop offset="48%" stopColor={BASE} />
          <stop offset="100%" stopColor={SOMBRA} />
        </linearGradient>
        <linearGradient id={`${id}-palma`} x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor={LUZ} />
          <stop offset="100%" stopColor={BASE} />
        </linearGradient>
        <linearGradient id={`${id}-libreta`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="100%" stopColor="#dfd9ff" />
        </linearGradient>
        <radialGradient id={`${id}-panza`} cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-recorte-torso`}>
          <path d={TORSO} />
        </clipPath>
      </defs>

      <ellipse cx="100" cy="236" rx="15.5" ry="11.2" fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth={TRAZO_CUERPO} />
      <ellipse cx="136" cy="236" rx="15.5" ry="11.2" fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth={TRAZO_CUERPO} />

      <path d={TORSO} fill={`url(#${id}-cuerpo)`} />
      <g clipPath={`url(#${id}-recorte-torso)`}>
        <ellipse cx="114" cy="202" rx="24" ry="20" fill={`url(#${id}-panza)`} />
        <ellipse cx="118" cy="173" rx="34" ry="11" fill={HONDO} opacity="0.42" />
        <path d="M80 220Q118 236 156 216L156 240L80 240Z" fill={HONDO} opacity="0.28" />
      </g>
      <path d={TORSO} fill="none" stroke={TRAZO} strokeWidth={TRAZO_CUERPO} strokeLinejoin="round" />

      {gesto === "feliz" && (
        <>
          <BrazoIzquierdo id={id} />
          <BrazoSaludo id={id} saludando={saludando} />
        </>
      )}
      {gesto === "hablando" && (
        <>
          <Libreta id={id} />
          {saludando ? (
            <BrazoSaludo id={id} saludando />
          ) : (
            <path
              d="M150 185C166 194 162 214 141 215C130 216 125 206 132 199C138 194 144 195 148 192"
              fill={`url(#${id}-cuerpo)`}
              stroke={TRAZO}
              strokeWidth={TRAZO_CUERPO}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </>
      )}
      {gesto === "preocupado" && (
        <>
          <BrazoIzquierdo id={id} />
          <ManoAlto id={id} />
        </>
      )}

      <Cabeza cara={CARA[gesto]} id={id} />

      {gesto === "feliz" && (
        <>
          <Destello x={48} y={96} r={10} color={LUZ} />
          <Destello x={198} y={129} r={7} color="#fff" />
        </>
      )}
      {gesto === "hablando" && (
        <>
          <circle cx="196" cy="58" r="4.2" fill={LUZ} opacity="0.55" />
          <circle cx="206" cy="46" r="2.6" fill="#fff" opacity="0.5" />
        </>
      )}
      {gesto === "preocupado" && <Destello x={206} y={142} r={8} color={LUZ} />}
    </svg>
  );
}
