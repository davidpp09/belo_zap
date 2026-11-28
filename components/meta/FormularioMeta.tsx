import { useState } from "react";
import type { NuevaMeta } from "@/lib/contrato";
import { Boton } from "@/components/ui/Boton";
import { leerMontoUsd } from "./formato";

interface Props {
  onCrear: (datos: NuevaMeta) => void;
  creando: boolean;
  error: string | null;
}

const claseCampo =
  "h-12 rounded-control border border-borde bg-superficie px-4 text-base text-texto " +
  "placeholder:text-texto-suave focus:border-acento focus:outline-none";

function manana(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 1);
  return fecha.toLocaleDateString("en-CA");
}

export function FormularioMeta({ onCrear, creando, error }: Props) {
  const [nombre, setNombre] = useState("");
  const [monto, setMonto] = useState("");
  const [fechaLimite, setFechaLimite] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);

  function enviar() {
    const centavos = leerMontoUsd(monto);
    if (nombre.trim() === "") return setAviso("Ponle un nombre a tu meta.");
    if (centavos === null) return setAviso("Escribe el monto en dólares, por ejemplo 800.");
    if (fechaLimite === "") return setAviso("Elige para cuándo la quieres.");
    setAviso(null);
    onCrear({ nombre: nombre.trim(), monto: centavos, fechaLimite });
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(evento) => {
        evento.preventDefault();
        enviar();
      }}
    >
      <h2 className="text-xl font-bold text-texto">¿Para qué quieres ahorrar?</h2>

      <label className="flex flex-col gap-2 text-sm text-texto-suave">
        Nombre
        <input
          value={nombre}
          maxLength={60}
          onChange={(evento) => setNombre(evento.target.value)}
          placeholder="Por ejemplo: Viaje a Brasil"
          className={claseCampo}
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-texto-suave">
        Monto en dólares
        <input
          value={monto}
          inputMode="decimal"
          onChange={(evento) => setMonto(evento.target.value)}
          placeholder="800"
          className={`${claseCampo} tabular-nums`}
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-texto-suave">
        Para cuándo
        <input
          type="date"
          min={manana()}
          value={fechaLimite}
          onChange={(evento) => setFechaLimite(evento.target.value)}
          className={`${claseCampo} [color-scheme:dark]`}
        />
      </label>

      <Boton type="submit" cargando={creando} textoCargando="Calculando…">
        Crear meta
      </Boton>

      {(aviso ?? error) && (
        <p role="alert" className="text-center text-sm text-alerta">
          {aviso ?? error}
        </p>
      )}
    </form>
  );
}
