import { useState, type ReactNode } from "react";
import type { Reglas } from "@/lib/contrato";
import { leerMontoUsd } from "@/components/meta/formato";
import { Boton } from "@/components/ui/Boton";
import { leerPorcentaje, montoEditable } from "./formatoReglas";

interface Props {
  reglas: Reglas;
  textoBoton: string;
  onGuardar: (reglas: Reglas) => void;
  guardando: boolean;
  error: string | null;
}

const claseCampo =
  "h-12 w-full rounded-control border border-borde bg-fondo px-4 text-base text-texto tabular-nums " +
  "focus:border-acento focus:outline-none";

function Campo({ etiqueta, ayuda, sufijo, children }: { etiqueta: string; ayuda: string; sufijo?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium text-texto">{etiqueta}</span>
      <span className="flex items-center gap-2">
        {children}
        {sufijo && <span className="shrink-0 text-sm text-texto-suave">{sufijo}</span>}
      </span>
      <span className="text-xs text-texto-suave">{ayuda}</span>
    </label>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-5 rounded-panel bg-superficie p-5">
      <legend className="float-left mb-1 text-base font-bold text-texto">{titulo}</legend>
      {children}
    </fieldset>
  );
}

export function FormularioReglas({ reglas, textoBoton, onGuardar, guardando, error }: Props) {
  const [impuestos, setImpuestos] = useState(String(reglas.impuestosPct).replace(".", ","));
  const [ahorro, setAhorro] = useState(String(reglas.ahorroPct).replace(".", ","));
  const [gastos, setGastos] = useState(montoEditable(reglas.gastosFijosMes));
  const [umbral, setUmbral] = useState(montoEditable(reglas.umbralCobro));
  const [limite, setLimite] = useState(montoEditable(reglas.escudoMaxDestinoNuevo));
  const [urgencia, setUrgencia] = useState(reglas.escudoUrgencia);
  const [aviso, setAviso] = useState<string | null>(null);

  function guardar() {
    const impuestosPct = leerPorcentaje(impuestos);
    const ahorroPct = leerPorcentaje(ahorro);
    const gastosFijosMes = leerMontoUsd(gastos);
    const umbralCobro = leerMontoUsd(umbral);
    const escudoMaxDestinoNuevo = leerMontoUsd(limite);

    if (impuestosPct === null || ahorroPct === null) return setAviso("Escribe los porcentajes entre 0 y 100.");
    if (gastosFijosMes === null || umbralCobro === null || escudoMaxDestinoNuevo === null) {
      return setAviso("Escribe los montos en dólares, por ejemplo 1.200.");
    }
    setAviso(null);
    onGuardar({ ...reglas, impuestosPct, ahorroPct, gastosFijosMes, umbralCobro, escudoMaxDestinoNuevo, escudoUrgencia: urgencia });
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(evento) => {
        evento.preventDefault();
        guardar();
      }}
    >
      <Grupo titulo="Cuando entra un cobro">
        <Campo etiqueta="Para impuestos" ayuda="Se aparta y se queda en dólares digitales (USDC)." sufijo="%">
          <input value={impuestos} inputMode="decimal" onChange={(e) => setImpuestos(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Para ahorro" ayuda="También se queda en USDC, lejos del gasto diario." sufijo="%">
          <input value={ahorro} inputMode="decimal" onChange={(e) => setAhorro(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Gastos fijos del mes" ayuda="Solo esto se convierte a pesos (COLt) para tus gastos." sufijo="USD">
          <input value={gastos} inputMode="decimal" onChange={(e) => setGastos(e.target.value)} className={claseCampo} />
        </Campo>
        <Campo etiqueta="Repartir cobros desde" ayuda="Los cobros más chicos no se reparten: solo te aviso." sufijo="USD">
          <input value={umbral} inputMode="decimal" onChange={(e) => setUmbral(e.target.value)} className={claseCampo} />
        </Campo>
      </Grupo>

      <Grupo titulo="Escudo antiestafas">
        <Campo
          etiqueta="Límite para destinos nuevos"
          ayuda="Si alguien te pide más que esto a una cuenta a la que nunca le enviaste, lo freno."
          sufijo="USD"
        >
          <input value={limite} inputMode="decimal" onChange={(e) => setLimite(e.target.value)} className={claseCampo} />
        </Campo>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span id="etiqueta-urgencia" className="text-sm font-medium text-texto">
              Revisar más a fondo si hay prisa
            </span>
            <span className="text-xs text-texto-suave">“Urgente”, “ya”: es la señal más común de estafa.</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={urgencia}
            aria-labelledby="etiqueta-urgencia"
            onClick={() => setUrgencia(!urgencia)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-150 ${urgencia ? "bg-menta" : "bg-borde"}`}
          >
            <span
              aria-hidden
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-fondo transition-transform duration-150 ${urgencia ? "translate-x-5" : ""}`}
            />
          </button>
        </div>
      </Grupo>

      <p className="text-center text-sm text-texto-suave">Puedes cambiarlas cuando quieras desde el inicio.</p>
      <Boton type="submit" cargando={guardando} textoCargando="Guardando…">
        {textoBoton}
      </Boton>
      {(aviso ?? error) && (
        <p role="alert" className="text-center text-sm text-alerta">
          {aviso ?? error}
        </p>
      )}
    </form>
  );
}
