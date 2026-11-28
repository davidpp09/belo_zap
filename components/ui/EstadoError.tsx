import { Boton } from "./Boton";

interface Props {
  titulo?: string;
  mensaje: string;
  onReintentar?: () => void;
}

export function EstadoError({ titulo = "No pudimos cargar esto", mensaje, onReintentar }: Props) {
  return (
    <div role="alert" className="flex flex-col gap-4 rounded-panel bg-superficie p-5">
      <div>
        <p className="text-base font-medium text-texto">{titulo}</p>
        <p className="mt-1 text-sm text-texto-suave">{mensaje}</p>
      </div>
      {onReintentar && (
        <Boton variante="texto" onClick={onReintentar}>
          Reintentar
        </Boton>
      )}
    </div>
  );
}
