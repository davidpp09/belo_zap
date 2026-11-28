import type { EstadoMeta } from "@/lib/contrato";

const estilos: Record<EstadoMeta, { texto: string; clase: string }> = {
  a_tiempo: { texto: "Vas a tiempo", clase: "border-menta/40 text-menta" },
  atrasada: { texto: "Vas por debajo del ritmo", clase: "border-ambar/40 text-ambar" },
  cumplida: { texto: "Meta cumplida", clase: "border-menta/40 text-menta" },
  cancelada: { texto: "Cancelada", clase: "border-borde text-texto-suave" },
};

export function EstadoMetaChip({ estado }: { estado: EstadoMeta }) {
  const { texto, clase } = estilos[estado];
  return (
    <p className={`inline-flex w-fit rounded-full border px-3 py-1 text-xs font-medium ${clase}`}>
      {texto}
    </p>
  );
}
