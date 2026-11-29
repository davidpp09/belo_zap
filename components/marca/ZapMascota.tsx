import { useId, type ReactNode } from "react";
import { BASE, Cabeza, DefsCabeza, HONDO, LUZ, SOMBRA, TRAZO, type ExpresionZap } from "./ZapCabeza";

export type GestoZap = "feliz" | "hablando" | "preocupado";

/** Lo que hace Zap en la presentación. Las animaciones viven en app/presentacion/presentacion.css (.zap-mov-*). */
export type MovimientoZap =
  | "reposo"
  | "saludo"
  | "festejo"
  | "hablando"
  | "escribiendo"
  | "puntitos"
  | "desconfia"
  | "alto";

interface Props {
  gesto?: GestoZap;
  /** Si no se indica, sale del gesto: feliz → reposo, hablando → hablando, preocupado → alto. */
  movimiento?: MovimientoZap;
  /** Atajo de la portada: equivale a movimiento="saludo". */
  saludando?: boolean;
  className?: string;
}

const POR_GESTO: Record<GestoZap, MovimientoZap> = { feliz: "reposo", hablando: "hablando", preocupado: "alto" };

const EXPRESION: Record<MovimientoZap, ExpresionZap> = {
  reposo: "tranquilo",
  saludo: "tranquilo",
  festejo: "festejo",
  hablando: "hablando",
  escribiendo: "escribiendo",
  puntitos: "pensando",
  desconfia: "desconfia",
  alto: "alerta",
};

const TORSO = "M86 172C80 184 78 214 92 227C106 237 130 237 144 227C158 214 156 184 150 172Z";
const GROSOR = 4.2;

/*
 * Brazos: el izquierdo gira en el hombro (90, 184) y el derecho en (150, 184); por eso cada trazo nace ahí.
 */
const BRAZO_IZQ = {
  normal: "M90 184C74 188 62 200 60 213C59 222 69 226 76 218C81 212 86 205 93 200",
  arriba: "M90 184C72 180 58 165 52 146C49 136 59 130 66 138C72 147 79 161 91 170",
};
const BRAZO_DER = {
  normal: "M150 184C166 188 178 200 180 213C181 222 171 226 164 218C159 212 154 205 147 200",
  saludo: "M150 184C167 182 182 170 187 151C190 141 180 135 173 143C167 152 160 164 148 171",
  arriba: "M150 184C168 180 182 165 188 146C191 136 181 130 174 138C168 147 161 161 149 170",
  explica: "M150 184C167 187 176 198 174 209C172 217 161 218 156 210C152 204 150 198 146 196",
  escribe: "M150 184C152 201 134 211 114 205C107 203 106 193 114 190C124 187 136 184 146 180",
  pecho: "M150 184C164 193 159 213 140 214C129 215 125 205 132 199C138 194 144 194 148 190",
  costado: "M150 184C165 190 173 203 170 214C168 221 158 222 154 214C151 208 149 201 146 197",
};

function Brazo({ d, id, clase, brillo }: { d: string; id: string; clase: string; brillo?: [number, number] }) {
  return (
    <g className={clase}>
      <path d={d} fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth={GROSOR} strokeLinecap="round" strokeLinejoin="round" />
      {brillo && <circle cx={brillo[0]} cy={brillo[1]} r="3" fill="#fff" opacity="0.45" />}
    </g>
  );
}

function Destello({ x, y, r, color, clase }: { x: number; y: number; r: number; color: string; clase?: string }) {
  const c = r * 0.44;
  return (
    <path
      className={clase}
      d={`M${x} ${y - r}L${x + c} ${y - c}L${x + r} ${y}L${x + c} ${y + c}L${x} ${y + r}L${x - c} ${y + c}L${x - r} ${y}L${x - c} ${y - c}Z`}
      fill={color}
    />
  );
}

function Libreta({ id }: { id: string }) {
  return (
    <g className="zap-libreta">
      <g transform="translate(62 174) rotate(-11)">
        <rect x="3" y="5" width="42" height="48" rx="7" fill={TRAZO} opacity="0.32" />
        <rect x="0" y="2" width="42" height="48" rx="7" fill={`url(#${id}-libreta)`} stroke={TRAZO} strokeWidth="3.4" />
        <path className="zap-linea-1" d="M9 18H31" stroke={BASE} strokeWidth="2.6" strokeLinecap="round" />
        <path className="zap-linea-2" d="M9 27H31" stroke={BASE} strokeWidth="2.6" strokeLinecap="round" />
        <path className="zap-linea-3" d="M9 36H25" stroke={BASE} strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
        <path d="M9 5V-2M17 5V-2M25 5V-2M33 5V-2" stroke={TRAZO} strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** Brazos y accesorios de cada movimiento: [detrás del cuerpo, delante del cuerpo, delante de la cabeza]. */
function Pose({ movimiento, id }: { movimiento: MovimientoZap; id: string }): [ReactNode, ReactNode, ReactNode] {
  const izq = <Brazo d={BRAZO_IZQ.normal} id={id} clase="zap-mano-izq" />;

  switch (movimiento) {
    case "saludo":
      return [null, <>{izq}<Brazo d={BRAZO_DER.saludo} id={id} clase="zap-mano-der" brillo={[180, 148]} /></>, null];
    case "festejo":
      return [
        null,
        <>
          <Brazo d={BRAZO_IZQ.arriba} id={id} clase="zap-mano-izq" brillo={[59, 143]} />
          <Brazo d={BRAZO_DER.arriba} id={id} clase="zap-mano-der" brillo={[181, 143]} />
        </>,
        <>
          <Destello x={42} y={95.5} r={11.5} color={LUZ} clase="zap-chispa-1" />
          <Destello x={202} y={91.3} r={9.3} color="#fff" clase="zap-chispa-2" />
          <Destello x={196} y={128.5} r={6.5} color={LUZ} clase="zap-chispa-3" />
        </>,
      ];
    case "hablando":
      return [null, <>{izq}<Brazo d={BRAZO_DER.explica} id={id} clase="zap-mano-der" /></>, null];
    case "escribiendo":
      return [
        null,
        <>
          <Libreta id={id} />
          <g className="zap-mano-izq">
            <circle cx="72" cy="212" r="9.5" fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth="4" />
            <circle cx="69.5" cy="209.5" r="2.4" fill="#fff" opacity="0.4" />
          </g>
          <g className="zap-mano-der">
            <path d={BRAZO_DER.escribe} fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth={GROSOR} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M114 195L95 204" stroke={TRAZO} strokeWidth="5.2" strokeLinecap="round" />
            <path d="M113 195.5L97 203" stroke={LUZ} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="94" cy="204.5" r="1.8" fill="#1b1533" />
          </g>
        </>,
        null,
      ];
    case "puntitos":
      return [
        null,
        <>{izq}<Brazo d={BRAZO_DER.pecho} id={id} clase="zap-mano-der" /></>,
        <g>
          <circle className="zap-punto-1" cx="182" cy="54" r="4.2" fill={LUZ} stroke={TRAZO} strokeWidth="2" />
          <circle className="zap-punto-2" cx="195" cy="41" r="5.6" fill={LUZ} stroke={TRAZO} strokeWidth="2" />
          <circle className="zap-punto-3" cx="211" cy="27" r="7.4" fill={LUZ} stroke={TRAZO} strokeWidth="2" />
        </g>,
      ];
    case "desconfia":
      return [null, <>{izq}<Brazo d={BRAZO_DER.costado} id={id} clase="zap-mano-der" /></>, null];
    case "alto": {
      const brazo = "M150 184C165 180 177 170 183 155";
      return [
        <g key="anillo" className="zap-anillo-alto">
          <circle cx="184" cy="150" r="24" fill={BASE} opacity="0.16" />
          <circle cx="184" cy="150" r="19.5" fill="none" stroke={LUZ} strokeWidth="2.6" strokeDasharray="6.5 5.5" strokeLinecap="round" />
        </g>,
        <>
          {izq}
          <g className="zap-mano-der">
            <path d={brazo} fill="none" stroke={TRAZO} strokeWidth="18.5" strokeLinecap="round" />
            <path d={brazo} fill="none" stroke={`url(#${id}-cuerpo)`} strokeWidth="10.5" strokeLinecap="round" />
            <g transform="translate(184 150) rotate(10)">
              <ellipse rx="11.5" ry="13.5" fill={`url(#${id}-palma)`} stroke={TRAZO} strokeWidth="3.8" />
              <path d="M-3.8 -11V-2.5M1.2 -12V-2.5M6 -9V-2" stroke={TRAZO} strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
              <ellipse cx="-2" cy="4.2" rx="4.4" ry="3" fill="#fff" opacity="0.3" />
            </g>
          </g>
        </>,
        null,
      ];
    }
    default:
      return [null, <>{izq}<Brazo d={BRAZO_DER.normal} id={id} clase="zap-mano-der" /></>, null];
  }
}

/**
 * Zap, la mascota de Belo Zap, de cuerpo entero: un personajito con capucha en punta de rayo.
 * Cada movimiento trae su cara, su pose y su animación (en presentacion.css, con prefers-reduced-motion).
 * Los colores salen de --zap-luz, --zap-base, --zap-sombra, --zap-hondo y --zap-trazo.
 */
export function ZapMascota({ gesto = "feliz", movimiento, saludando = false, className = "" }: Props) {
  const id = `zap-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const mov = movimiento ?? (saludando ? "saludo" : POR_GESTO[gesto]);
  const [atras, frente, encima] = Pose({ movimiento: mov, id });

  return (
    <svg viewBox="28 4 196 246" aria-hidden className={`zap-mov zap-mov-${mov} overflow-visible ${className}`}>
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
          <stop offset="100%" stopColor="#ece9ff" />
        </linearGradient>
        <radialGradient id={`${id}-panza`} cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-recorte-torso`}>
          <path d={TORSO} />
        </clipPath>
      </defs>

      <g className="zap-personaje">
        {atras}
        <g className="zap-cuerpo">
          <ellipse cx="100" cy="236" rx="15.5" ry="11.2" fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth={GROSOR} />
          <ellipse cx="136" cy="236" rx="15.5" ry="11.2" fill={`url(#${id}-cuerpo)`} stroke={TRAZO} strokeWidth={GROSOR} />
          <path d={TORSO} fill={`url(#${id}-cuerpo)`} />
          <g clipPath={`url(#${id}-recorte-torso)`}>
            <ellipse cx="114" cy="202" rx="24" ry="20" fill={`url(#${id}-panza)`} />
            <ellipse cx="118" cy="173" rx="34" ry="11" fill={HONDO} opacity="0.42" />
            <path d="M80 220Q118 236 156 216L156 240L80 240Z" fill={HONDO} opacity="0.28" />
          </g>
          <path d={TORSO} fill="none" stroke={TRAZO} strokeWidth={GROSOR} strokeLinejoin="round" />
        </g>
        {frente}
        <Cabeza cara={EXPRESION[mov]} id={id} />
        {encima}
      </g>
    </svg>
  );
}
