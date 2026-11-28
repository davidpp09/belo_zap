import { Evidencia } from "@/components/propuesta/Evidencia";

const MAXIMO_VISIBLE = 4;

// Los patrones usan todo el historial: listar decenas de IDs tapa la tarjeta, así que se muestra el rango.
export function EvidenciaResumida({ ids }: { ids: string[] }) {
  if (ids.length <= MAXIMO_VISIBLE) return <Evidencia ids={ids} />;

  return (
    <p className="text-xs text-texto-suave">
      Los números salen de {ids.length} movimientos de tu historial:{" "}
      <span className="font-mono text-texto">
        {ids[0]} … {ids[ids.length - 1]}
      </span>
    </p>
  );
}
