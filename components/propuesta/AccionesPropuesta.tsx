import type { OrigenPrecio } from "@/lib/contrato";
import type { EstadoModo } from "@/app/_hooks/useModo";
import { AprobarSegunModo } from "@/components/ui/AprobarSegunModo";
import { Boton } from "@/components/ui/Boton";

interface Props {
  onAprobar: () => void;
  onRechazar: () => void;
  aprobando: boolean;
  rechazando: boolean;
  error: string | null;
  modo: EstadoModo;
  origen: OrigenPrecio;
}

export function AccionesPropuesta(props: Props) {
  const { aprobando, rechazando, error } = props;
  const ocupado = aprobando || rechazando;

  return (
    <div className="flex flex-col gap-3">
      <AprobarSegunModo
        modo={props.modo}
        origen={props.origen}
        onAprobar={props.onAprobar}
        aprobando={aprobando}
        disabled={ocupado}
      />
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
