import type { Centavos, PropuestaReparto } from "@/lib/contrato";
import { formatearCop } from "@/lib/dinero/formato";

export interface Segmento {
  clave: keyof PropuestaReparto["reparto"];
  etiqueta: string;
  detalle: string;
  monto: Centavos;
  color: string;
}

export function segmentosDe(propuesta: PropuestaReparto): Segmento[] {
  const { reparto } = propuesta;
  const segmentos: Segmento[] = [
    {
      clave: "impuestos",
      etiqueta: "Impuestos",
      detalle: "Se queda en USDC",
      monto: reparto.impuestos,
      color: "bg-reparto-impuestos",
    },
    {
      clave: "ahorro",
      etiqueta: "Ahorro",
      detalle: "Se queda en USDC",
      monto: reparto.ahorro,
      color: "bg-reparto-ahorro",
    },
    {
      clave: "convertir",
      etiqueta: "A pesos para tus gastos",
      detalle: `≈ ${formatearCop(propuesta.convertirEnCop)}`,
      monto: reparto.convertir,
      color: "bg-reparto-convertir",
    },
    {
      clave: "libre",
      etiqueta: "Libre",
      detalle: "Se queda en USDC",
      monto: reparto.libre,
      color: "bg-reparto-libre",
    },
  ];
  return segmentos.filter((segmento) => segmento.monto > 0);
}
