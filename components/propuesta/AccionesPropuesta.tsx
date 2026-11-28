import { AvisoSoloCotizacion } from "@/components/ui/AvisoSoloCotizacion";
import { Boton } from "@/components/ui/Boton";

interface Props {
  onAprobar: () => void;
  onRechazar: () => void;
  aprobando: boolean;
  rechazando: boolean;
  error: string | null;
  soloCotizacion: boolean;
}

export function AccionesPropuesta(props: Props) {
  const { aprobando, rechazando, error, soloCotizacion } = props;
  const ocupado = aprobando || rechazando;

  return (
    <div className="flex flex-col gap-3">
      {soloCotizacion ? (
        <AvisoSoloCotizacion />
      ) : (
        <>
          <p className="text-center text-sm text-texto-suave">No se mueve nada hasta que apruebes.</p>
          <Boton onClick={props.onAprobar} cargando={aprobando} disabled={ocupado}>
            Aprobar
          </Boton>
        </>
      )}
      <Boton variante="texto" onClick={props.onRechazar} cargando={rechazando} disabled={ocupado}>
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
