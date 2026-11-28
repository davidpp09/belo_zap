import { Mail } from "lucide-react";
import { useState } from "react";
import { Boton } from "@/components/ui/Boton";

const LARGO_CODIGO = 6;

interface Props {
  codigoDemo?: string;
  onEnviar: (codigo: string) => void;
  enviando: boolean;
  error: string | null;
  deshabilitado: boolean;
}

export function FormularioCodigo({ codigoDemo, onEnviar, enviando, error, deshabilitado }: Props) {
  const [codigo, setCodigo] = useState("");
  const completo = codigo.length === LARGO_CODIGO;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (completo) onEnviar(codigo);
      }}
    >
      {codigoDemo && (
        <p className="flex items-center gap-2 rounded-control border border-dashed border-borde px-4 py-3 text-sm text-texto-suave">
          <Mail size={20} strokeWidth={1.5} aria-hidden className="shrink-0" />
          <span>
            Correo de Belo (simulado): tu código es{" "}
            <span className="font-mono text-texto">{codigoDemo}</span>
          </span>
        </p>
      )}

      <label htmlFor="codigo" className="text-sm text-texto-suave">
        Código del correo
      </label>
      <input
        id="codigo"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={LARGO_CODIGO}
        value={codigo}
        onChange={(evento) => setCodigo(evento.target.value.replace(/\D/g, ""))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "error-codigo" : undefined}
        disabled={deshabilitado}
        className="h-14 rounded-control border border-borde bg-superficie px-4 text-center font-mono text-2xl tracking-[0.4em] text-texto focus:border-acento focus:outline-none aria-invalid:border-alerta"
      />
      {error && (
        <p id="error-codigo" role="alert" className="text-sm text-alerta">
          {error}
        </p>
      )}

      <Boton type="submit" disabled={!completo || deshabilitado} cargando={enviando}>
        Aprobar en Belo
      </Boton>
    </form>
  );
}
