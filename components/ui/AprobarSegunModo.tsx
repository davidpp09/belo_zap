import type { OrigenPrecio } from "@/lib/contrato";
import type { EstadoModo } from "@/app/_hooks/useModo";
import { AvisoSoloCotizacion } from "./AvisoSoloCotizacion";
import { Boton } from "./Boton";
import { Esqueleto } from "./Esqueleto";

interface Props {
  modo: EstadoModo;
  origen?: OrigenPrecio;
  onAprobar: () => void;
  aprobando: boolean;
  disabled: boolean;
  textoCargando?: string;
}

export function AprobarSegunModo(props: Props) {
  if (props.modo === "cargando") {
    return <Esqueleto className="h-14 w-full" />;
  }

  if (props.modo === "real") return <AvisoSoloCotizacion origen={props.origen} />;

  return (
    <>
      <p className="text-center text-sm text-texto-suave">No se mueve nada hasta que apruebes.</p>
      <Boton
        onClick={props.onAprobar}
        cargando={props.aprobando}
        textoCargando={props.textoCargando}
        disabled={props.disabled}
      >
        Aprobar
      </Boton>
    </>
  );
}
