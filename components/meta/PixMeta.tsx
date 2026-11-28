import { useState } from "react";
import type { PreviewPixMeta } from "@/lib/contrato";
import { formatearMoneda } from "@/lib/dinero/formato";
import { Boton } from "@/components/ui/Boton";
import { Fila } from "./Fila";
import { formatearBrl } from "./formato";

interface Props {
  preview: PreviewPixMeta | null;
  onPrevisualizar: (clavePix: string) => void;
  previsualizando: boolean;
  error: string | null;
}

export function PixMeta({ preview, onPrevisualizar, previsualizando, error }: Props) {
  const [clave, setClave] = useState("");
  const vacia = clave.trim() === "";

  return (
    <section aria-labelledby="titulo-pix" className="flex flex-col gap-4 rounded-panel border border-borde p-5">
      <div className="flex flex-col gap-1">
        <h2 id="titulo-pix" className="text-base font-bold text-texto">
          ¿Lo usas en Brasil?
        </h2>
        <p className="text-sm text-texto-suave">Mira cómo se vería pagar por Pix con lo que apartaste.</p>
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (!vacia) onPrevisualizar(clave.trim());
        }}
      >
        <label className="flex flex-col gap-2 text-sm text-texto-suave">
          Clave Pix
          <input
            value={clave}
            maxLength={77}
            onChange={(evento) => setClave(evento.target.value)}
            placeholder="correo, teléfono o clave aleatoria"
            className="h-12 rounded-control border border-borde bg-superficie px-4 text-base text-texto placeholder:text-texto-suave focus:border-acento focus:outline-none"
          />
        </label>
        <Boton type="submit" variante="secundario" cargando={previsualizando} disabled={vacia}>
          Ver cómo quedaría
        </Boton>
        {error && (
          <p role="alert" className="text-center text-sm text-alerta">
            {error}
          </p>
        )}
      </form>

      {preview && (
        <div className="flex animate-aparecer flex-col gap-2">
          <dl className="divide-y divide-borde">
            <Fila etiqueta="A la clave">
              <span className="break-all font-mono">{preview.clavePix}</span>
            </Fila>
            <Fila etiqueta="Sale de tu meta">{formatearMoneda(preview.descuenta, "USDC")}</Fila>
            <Fila etiqueta="Llegaría">{formatearBrl(preview.recibeBrl)}</Fila>
            <Fila etiqueta="Comisión">{formatearBrl(preview.comisionBrl)}</Fila>
          </dl>
          <p className="text-xs text-texto-suave">{preview.precio}</p>
          <p className="text-xs text-texto-suave">
            Es solo una vista previa simulada: no se confirma y la plata no se mueve.
          </p>
        </div>
      )}
    </section>
  );
}
