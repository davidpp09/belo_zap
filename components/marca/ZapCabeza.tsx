import { useId } from "react";

export type CaraZap = "tranquilo" | "pensando" | "alerta";

/*
 * Colores de la capucha: salen de variables CSS para que cada sección lo tiña sin duplicar el dibujo
 * (la presentación lo pasa a rojo en el escudo). Los valores por defecto son los de "tranquilo".
 */
export const LUZ = "var(--zap-luz, #6cf7cb)";
export const BASE = "var(--zap-base, #1ac4a5)";
export const SOMBRA = "var(--zap-sombra, #0e8f85)";
export const HONDO = "var(--zap-hondo, #0b6e69)";
export const TRAZO = "var(--zap-trazo, #0a4f52)";

const OJO = "#1b1533";

/** Capucha en punta de rayo: pico inclinado a la derecha y un segundo pico al costado. */
export const CAPUCHA =
  "M118 175C72 175 50 150 50 114C50 70 92 32 138 14C145 11 150 16 147 24C141 42 137 54 139 63C158 67 176 72 187 81C193 86 192 95 189 106C183 145 161 175 118 175Z";

/** Degradados y recortes compartidos por la cabeza y el cuerpo. `id` debe ser único por SVG. */
export function DefsCabeza({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-capucha`} x1="15%" y1="10%" x2="88%" y2="92%">
        <stop offset="0%" stopColor={LUZ} />
        <stop offset="52%" stopColor={BASE} />
        <stop offset="100%" stopColor={SOMBRA} />
      </linearGradient>
      <radialGradient id={`${id}-cara`} cx="42%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#fffaf2" />
        <stop offset="68%" stopColor="#fcebda" />
        <stop offset="100%" stopColor="#f2d5b2" />
      </radialGradient>
      <radialGradient id={`${id}-rubor`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ff8a75" stopOpacity="0.68" />
        <stop offset="65%" stopColor="#ff9d8a" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#ff9d8a" stopOpacity="0" />
      </radialGradient>
      <clipPath id={`${id}-recorte-capucha`}>
        <path d={CAPUCHA} />
      </clipPath>
      <clipPath id={`${id}-recorte-cara`}>
        <ellipse cx="116" cy="122" rx="45.5" ry="41.5" />
      </clipPath>
    </>
  );
}

function Cara({ cara, id, icono }: { cara: CaraZap; id: string; icono: boolean }) {
  const ceja = icono ? 4.4 : 3.6;
  const boca = icono ? 3.8 : 3.2;
  const dx = cara === "pensando" ? 2.2 : 0;
  const dy = cara === "pensando" ? -1.8 : 0;
  const rx = icono ? 7.4 : 6.7;
  const ry = icono ? 8.8 : 8.1;
  const brillo = icono ? 2.7 : 2.5;

  return (
    <>
      <ellipse cx="87" cy="133" rx="10.5" ry="6.8" fill={`url(#${id}-rubor)`} />
      <ellipse cx="145" cy="133" rx="10.5" ry="6.8" fill={`url(#${id}-rubor)`} />

      {cara === "tranquilo" && (
        <path d="M90 105Q99 98 108 104M124 104Q133 98 142 105" fill="none" stroke={TRAZO} strokeWidth={ceja} strokeLinecap="round" />
      )}
      {cara === "pensando" && (
        <path d="M90 105Q99 101 108 105M124 100Q134 93 143 99" fill="none" stroke={TRAZO} strokeWidth={ceja} strokeLinecap="round" />
      )}
      {cara === "alerta" && (
        <path d="M90 102L109 108M142 102L123 108" fill="none" stroke={TRAZO} strokeWidth={ceja + 0.4} strokeLinecap="round" />
      )}

      <g className="zap-ojos">
        {[99, 133].map((x) => (
          <g key={x}>
            <ellipse cx={x + dx} cy={120 + dy} rx={rx} ry={ry} fill={OJO} />
            <ellipse cx={x + dx + 0.6} cy={123.8 + dy} rx="3.4" ry="1.8" fill={LUZ} opacity="0.38" />
            <circle cx={x + dx - 2.3} cy={117.3 + dy} r={brillo} fill="#fff" />
            <circle cx={x + dx + 2.3} cy={122.1 + dy} r="1.2" fill="#fff" opacity="0.9" />
          </g>
        ))}
      </g>

      <ellipse cx="116" cy="127" rx="3.7" ry="2.5" fill="#f09a82" />
      <ellipse cx="115" cy="126.2" rx="1.4" ry="0.8" fill="#ffd9cc" opacity="0.85" />

      {cara === "tranquilo" && (
        <>
          <path d="M105 135Q116 146 127 135" fill="none" stroke="#c23b4e" strokeWidth={boca} strokeLinecap="round" />
          <path d="M108 137Q116 144 124 137Q116 141 108 137Z" fill="#f06277" opacity="0.65" />
        </>
      )}
      {cara === "pensando" && (
        <>
          <ellipse cx="118.5" cy="139" rx={icono ? 4.3 : 3.8} ry={icono ? 3.8 : 3.3} fill="#c94b5d" />
          <ellipse cx="117.5" cy="138" rx="1.4" ry="1.1" fill="#ff9eb0" opacity="0.7" />
        </>
      )}
      {cara === "alerta" && <path d="M106 139H126" fill="none" stroke="#b5334a" strokeWidth={boca + 0.4} strokeLinecap="round" />}
    </>
  );
}

/** La cabeza con capucha, dibujada en coordenadas del cuerpo entero (lienzo de 240 × 280). */
export function Cabeza({ cara, id, icono = false }: { cara: CaraZap; id: string; icono?: boolean }) {
  return (
    <g>
      <path d={CAPUCHA} fill={`url(#${id}-capucha)`} />
      <g clipPath={`url(#${id}-recorte-capucha)`}>
        <path d="M186 76C174 128 152 162 74 166C98 182 176 184 198 118Z" fill={HONDO} opacity="0.42" />
        <path d="M60 110C60 72 96 38 136 22C110 42 74 74 68 112Z" fill="#fff" opacity="0.22" />
        <path d="M88 64C102 48 120 35 134 27C137 25 139 29 135 33C122 43 106 55 95 69C91 73 84 69 88 64Z" fill="#fff" opacity="0.58" />
        <circle cx="80" cy="79" r="3.4" fill="#fff" opacity="0.52" />
        <path d="M162 76C171 78 179 81 183 86C176 85 169 82 161 80Z" fill="#fff" opacity="0.35" />
      </g>
      <path d={CAPUCHA} fill="none" stroke={TRAZO} strokeWidth={icono ? 5.2 : 4.2} strokeLinecap="round" strokeLinejoin="round" />

      <ellipse cx="116" cy="122" rx="45.5" ry="41.5" fill={`url(#${id}-cara)`} />
      <g clipPath={`url(#${id}-recorte-cara)`}>
        <path d="M66 122A50 46 0 1 1 166 122A45.5 41.5 0 1 0 70.5 122Z" fill={HONDO} opacity="0.22" transform="translate(2 4)" />
        <ellipse cx="116" cy="122" rx="45.5" ry="41.5" fill="none" stroke={SOMBRA} strokeWidth="7" opacity="0.16" />
      </g>
      <ellipse cx="116" cy="122" rx="45.5" ry="41.5" fill="none" stroke={TRAZO} strokeWidth={icono ? 3.8 : 3.2} />

      <Cara cara={cara} id={id} icono={icono} />
    </g>
  );
}

/** Solo la cabeza, para la app (24 a 112 px): con trazos más gruesos para que se lea en chico. */
export function ZapCabeza({ cara = "tranquilo", className = "" }: { cara?: CaraZap; className?: string }) {
  const id = `zap-cabeza-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;

  return (
    <svg viewBox="36 6 168 176" aria-hidden className={className}>
      <defs>
        <DefsCabeza id={id} />
      </defs>
      <Cabeza cara={cara} id={id} icono />
    </svg>
  );
}
