import { CircleCheck, CircleX, Clock, Mail, type LucideIcon } from "lucide-react";
import type { EstadoOperacion, PropuestaReparto } from "@/lib/contrato";
import { Boton, BotonEnlace } from "@/components/ui/Boton";
import { Evidencia } from "./Evidencia";

const estados: Partial<Record<EstadoOperacion, { titulo: string; icono: LucideIcon; tono: string }>> = {
  esperando_aprobacion: { titulo: "Falta aprobarlo en Belo", icono: Mail, tono: "text-ambar" },
  procesando: { titulo: "Belo está procesando la conversión", icono: Clock, tono: "text-ambar" },
  confirmada: { titulo: "Listo, se hizo el reparto", icono: CircleCheck, tono: "text-menta" },
  cancelada: { titulo: "Rechazaste la propuesta", icono: CircleX, tono: "text-texto-suave" },
  desconocida: { titulo: "Estamos confirmando tu operación…", icono: Clock, tono: "text-ambar" },
  fallida: { titulo: "No se pudo completar", icono: CircleX, tono: "text-alerta" },
};

const generico = { titulo: "Esta propuesta ya no está pendiente", icono: Clock, tono: "text-texto-suave" };

interface Props {
  propuesta: PropuestaReparto;
  onRevalidar: () => void;
  revalidando: boolean;
}

export function ResultadoPropuesta({ propuesta, onRevalidar, revalidando }: Props) {
  const { titulo, icono: Icono, tono } = estados[propuesta.estado] ?? generico;

  return (
    <section role="status" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-panel bg-superficie p-5">
        <div className={`flex items-center gap-2 ${tono}`}>
          <Icono size={20} strokeWidth={1.5} aria-hidden />
          <h2 className="text-base font-medium">{titulo}</h2>
        </div>
        <p className="text-sm text-texto">{propuesta.explicacion}</p>
        <Evidencia ids={propuesta.evidencia} />
      </div>

      {propuesta.estado === "desconocida" && (
        <Boton onClick={onRevalidar} cargando={revalidando}>
          Revisar de nuevo
        </Boton>
      )}
      <BotonEnlace href="/" variante="texto">
        Volver al inicio
      </BotonEnlace>
    </section>
  );
}
