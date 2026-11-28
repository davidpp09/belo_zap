import type { Moneda } from "@/lib/contrato";
import { formatearMoneda } from "@/lib/dinero/formato";
import { partirMonto } from "./partirMonto";

type Tamano = "grande" | "mediano";
type Tono = "texto" | "menta";

interface Props {
  moneda: Moneda;
  /** COLt en unidades enteras; el resto en centésimos. */
  valor: number;
  tamano?: Tamano;
  tono?: Tono;
  aproximado?: boolean;
}

const tamanos: Record<Tamano, { numero: string; etiqueta: string }> = {
  grande: { numero: "text-5xl", etiqueta: "text-2xl" },
  mediano: { numero: "text-3xl", etiqueta: "text-lg" },
};

const tonos: Record<Tono, string> = {
  texto: "text-texto",
  menta: "text-menta",
};

export function Monto({ moneda, valor, tamano = "grande", tono = "texto", aproximado = false }: Props) {
  const formateado = formatearMoneda(valor, moneda);
  const partes = partirMonto(formateado);
  const estilo = tamanos[tamano];

  return (
    <p className={`flex items-baseline gap-2 tabular-nums ${tonos[tono]}`}>
      <span className={`${estilo.etiqueta} font-medium opacity-80`}>
        {aproximado ? "≈ " : ""}
        {partes.moneda}
      </span>
      <span className={`${estilo.numero} font-bold tracking-tight`}>
        {partes.entero}
        {partes.decimales && (
          <span className={`${estilo.etiqueta} font-medium text-texto-suave`}>,{partes.decimales}</span>
        )}
      </span>
    </p>
  );
}
