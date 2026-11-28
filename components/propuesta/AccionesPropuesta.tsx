import { Boton } from "@/components/ui/Boton";

interface Props {
  onAprobar: () => void;
  onRechazar: () => void;
  aprobando: boolean;
  rechazando: boolean;
  error: string | null;
}

export function AccionesPropuesta({ onAprobar, onRechazar, aprobando, rechazando, error }: Props) {
  const ocupado = aprobando || rechazando;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-sm text-texto-suave">No se mueve nada hasta que apruebes.</p>
      <Boton onClick={onAprobar} cargando={aprobando} disabled={ocupado}>
        Aprobar
      </Boton>
      <Boton variante="texto" onClick={onRechazar} cargando={rechazando} disabled={ocupado}>
        Rechazar
      </Boton>
      {error && (
        <p role="alert" className="text-center text-sm text-alerta">
          {error}
        </p>
      )}
    </div>
  );
}
