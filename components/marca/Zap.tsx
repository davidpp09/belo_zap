export type EstadoZap = "tranquilo" | "pensando" | "alerta";

const estilos: Record<EstadoZap, { color: string; animacion: string; etiqueta: string }> = {
  tranquilo: { color: "text-menta", animacion: "motion-safe:animate-respirar", etiqueta: "Zap, tranquilo" },
  pensando: { color: "text-acento", animacion: "", etiqueta: "Zap, pensando" },
  alerta: { color: "text-alerta", animacion: "motion-safe:animate-sacudir", etiqueta: "Zap, en alerta" },
};

const trazo = {
  fill: "none",
  stroke: "var(--color-texto)",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Cara({ estado }: { estado: EstadoZap }) {
  if (estado === "tranquilo") {
    return (
      <>
        <path d="M15 27q3-3.5 6 0M27 27q3-3.5 6 0" {...trazo} />
        <path d="M21 33q3 2.5 6 0" {...trazo} />
      </>
    );
  }

  if (estado === "pensando") {
    return (
      <>
        <g className="motion-safe:animate-mirar">
          <circle cx="19" cy="24.5" r="2.2" fill="var(--color-texto)" />
          <circle cx="31" cy="24.5" r="2.2" fill="var(--color-texto)" />
        </g>
        <path d="M21 34h6" {...trazo} />
      </>
    );
  }

  return (
    <>
      <path d="M14 22.5l5-2.5M34 22.5l-5-2.5" {...trazo} />
      <circle cx="18" cy="27.5" r="2.8" fill="var(--color-texto)" />
      <circle cx="30" cy="27.5" r="2.8" fill="var(--color-texto)" />
      <ellipse cx="24" cy="35.5" rx="2.2" ry="2.6" fill="var(--color-texto)" />
    </>
  );
}

/** El avatar de Zap. Original: una cara cuadrada con el rayo de la marca como antena. */
export function Zap({ estado, className = "h-12 w-12" }: { estado: EstadoZap; className?: string }) {
  const { color, animacion, etiqueta } = estilos[estado];

  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label={etiqueta}
      className={`shrink-0 overflow-visible ${color} ${animacion} ${className}`}
    >
      <path
        d="M25.7 1.5 20 8.7h4l-.9 5.4 5.7-7.2h-4l.9-5.4Z"
        fill="currentColor"
        className={estado === "pensando" ? "motion-safe:animate-pulse" : ""}
      />
      <rect x="6" y="14" width="36" height="30" rx="12" fill="var(--color-superficie)" stroke="currentColor" strokeWidth="2.5" />
      <Cara estado={estado} />
    </svg>
  );
}
