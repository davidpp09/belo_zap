import { PlugZap } from "lucide-react";
import { clasesBoton } from "@/components/ui/Boton";

interface Props {
  aviso: string;
  urlConectar: string;
}

// Un <a> y no un Link: la URL es una ruta del servidor que redirige al login de Belo.
export function ConectarBelo({ aviso, urlConectar }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-panel border border-borde p-4">
      <p className="text-sm text-texto-suave">
        {aviso} Mientras tanto ves datos simulados.
      </p>
      <a href={urlConectar} className={clasesBoton("secundario")}>
        <PlugZap size={18} strokeWidth={1.5} aria-hidden className="mr-2" />
        Conectar con Belo
      </a>
    </div>
  );
}
