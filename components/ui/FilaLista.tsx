import type { ReactNode } from "react";

interface Props {
  titulo: ReactNode;
  detalle?: ReactNode;
  valor: ReactNode;
  valorDetalle?: ReactNode;
  marcador?: ReactNode;
}

export function FilaLista({ titulo, detalle, valor, valorDetalle, marcador }: Props) {
  return (
    <li className="flex items-center gap-3 py-4">
      {marcador}
      <div className="min-w-0 flex-1">
        <p className="truncate text-base text-texto">{titulo}</p>
        {detalle && <p className="truncate text-sm text-texto-suave">{detalle}</p>}
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p className="text-base text-texto">{valor}</p>
        {valorDetalle && <p className="text-xs text-texto-suave">{valorDetalle}</p>}
      </div>
    </li>
  );
}
