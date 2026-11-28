import { Zap } from "@/components/marca/Zap";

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
        <p aria-live="polite" className="flex items-center gap-2 text-xs text-texto-suave">
          <Zap estado="pensando" className="h-6 w-6" />
          <span className="animate-pulse">redactando…</span>
        </p>
      )}
    </div>
  );
}
