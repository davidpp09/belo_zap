interface Props {
  texto: string;
  redactando: boolean;
  className?: string;
}

// La plantilla se muestra al instante; cuando llega el texto final, el cambio de key repite el fundido.
export function TextoIa({ texto, redactando, className = "text-base text-texto" }: Props) {
  return (
    <div className="flex flex-col gap-1">
      <p key={texto} className={`animate-aparecer ${className}`}>
        {texto}
      </p>
      {redactando && (
        <p aria-live="polite" className="animate-pulse text-xs text-texto-suave">
          redactando…
        </p>
      )}
    </div>
  );
}
