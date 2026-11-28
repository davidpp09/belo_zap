import { CircleCheck, CircleX, Clock, Mail, type LucideIcon } from "lucide-react";
import type { EstadoOperacion, RevisionEscudo } from "@/lib/contrato";
import { BotonEnlace } from "@/components/ui/Boton";

const estados: Partial<Record<EstadoOperacion, { titulo: string; icono: LucideIcon; tono: string }>> = {
  esperando_aprobacion: { titulo: "Falta aprobarlo en Belo", icono: Mail, tono: "text-ambar" },
  procesando: { titulo: "Belo está procesando el envío", icono: Clock, tono: "text-ambar" },
  confirmada: { titulo: "Listo, se envió", icono: CircleCheck, tono: "text-menta" },
  cancelada: { titulo: "Cancelaste el envío", icono: CircleX, tono: "text-texto-suave" },
  desconocida: { titulo: "Estamos confirmando tu operación…", icono: Clock, tono: "text-ambar" },
  fallida: { titulo: "No se pudo enviar", icono: CircleX, tono: "text-alerta" },
};

const generico = { titulo: "Este envío ya no está pendiente", icono: Clock, tono: "text-texto-suave" };

export function ResultadoEnvio({ revision }: { revision: RevisionEscudo }) {
  const { titulo, icono: Icono, tono } = estados[revision.estado] ?? generico;

  return (
    <section role="status" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-panel bg-superficie p-5">
        <div className={`flex items-center gap-2 ${tono}`}>
          <Icono size={20} strokeWidth={1.5} aria-hidden />
          <h1 className="text-base font-medium">{titulo}</h1>
        </div>
        <p className="text-sm text-texto">{revision.explicacion}</p>
      </div>
      <BotonEnlace href="/" variante="texto">
        Volver al inicio
      </BotonEnlace>
    </section>
  );
}
