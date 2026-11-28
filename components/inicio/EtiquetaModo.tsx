import { FlaskConical, PlugZap, TriangleAlert } from "lucide-react";
import type { ModoConexion } from "@/lib/contrato";

export function EtiquetaModo({ modo }: { modo: ModoConexion }) {
  const real = modo.modo === "real";
  const Icono = real ? PlugZap : FlaskConical;

  return (
    <div className="flex flex-col gap-2">
      <p
        className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
          real ? "border-menta/40 text-menta" : "border-borde text-texto-suave"
        }`}
      >
        <Icono size={14} strokeWidth={1.5} aria-hidden />
        {real ? "Conectado a Belo" : "Modo demo · datos simulados"}
      </p>

      {modo.aviso && (
        <p role="status" className="flex items-start gap-2 text-xs text-ambar">
          <TriangleAlert size={14} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
          <span>
            {modo.aviso}
            {modo.urlConectar && (
              <>
                {" "}
                <a href={modo.urlConectar} className="underline underline-offset-4">
                  Conectar con Belo
                </a>
              </>
            )}
          </span>
        </p>
      )}
    </div>
  );
}
