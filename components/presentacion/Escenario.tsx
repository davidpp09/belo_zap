"use client";

import type { ReactNode } from "react";
import { ZapMascota, type GestoZap, type MovimientoZap } from "@/components/marca/ZapMascota";
import { Telefono } from "./Telefono";
import { usePasoActivo } from "./usePasoActivo";

export interface Paso {
  accion: string;
  zapDice: string;
  gesto: GestoZap;
  /** Qué hace Zap en este paso; si falta, sale del gesto (ver ZapMascota). */
  movimiento?: MovimientoZap;
  pantalla: ReactNode;
}

/** Cómo se mueve Zap alrededor del teléfono en este escenario (ver presentacion.css). */
export type Coreografia = "salto" | "acecho" | "elevador";

interface Props {
  id: string;
  coreografia: Coreografia;
  titulo: ReactNode;
  texto: string;
  pasos: Paso[];
  alerta?: boolean;
}

export function Escenario({
  id,
  coreografia,
  titulo,
  texto,
  pasos,
  alerta = false,
}: Props) {
  const { seccion, marcadores, paso: pasoActivo, activo } = usePasoActivo();

  return (
    <section
      ref={seccion}
      id={id}
      aria-labelledby={`${id}-titulo`}
      data-pasos={pasos.length}
      data-coreo={coreografia}
      data-paso={pasoActivo}
      data-activo={activo ? "si" : "no"}
      className={`pz-escenario relative ${alerta ? "pz-tono-alerta" : ""}`}
    >
      {pasos.map((paso, indice) => (
        <div
          key={paso.accion}
          ref={(marcador) => {
            marcadores.current[indice] = marcador;
          }}
          data-paso={indice + 1}
          aria-hidden
          className="pointer-events-none absolute inset-x-0"
          style={{
            top: `calc(50vh + ${indice} * (100% - 100vh) / ${pasos.length})`,
            height: `calc((100% - 100vh) / ${pasos.length})`,
          }}
        />
      ))}

      {alerta && (
        <div
          aria-hidden
          className="pz-resplandor pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_70%_40%,rgba(255,107,129,0.16),transparent_70%)]"
        />
      )}

      <div className="pz-fijo mx-auto grid max-w-[1200px] grid-cols-1 content-center items-center gap-6 px-5 py-10 md:px-10 lg:grid-cols-[1fr_auto] lg:gap-20 lg:py-20">
        <div className="flex max-w-[34rem] flex-col gap-8">
          <div className="flex flex-col gap-4">
            <h2
              id={`${id}-titulo`}
              className="text-3xl leading-[1.05] font-bold tracking-tight text-balance text-texto md:text-5xl"
            >
              {titulo}
            </h2>
            <p className="hidden text-lg leading-relaxed text-texto-suave lg:block">
              {texto}
            </p>
          </div>

          <ol className="hidden flex-col gap-3 lg:flex">
            {pasos.map((paso, indice) => (
              <li
                key={paso.accion}
                className={`pz-paso flex items-baseline gap-4 border-l-2 py-1 pl-4 text-base font-medium text-texto ${
                  alerta ? "border-alerta/60" : "border-menta/60"
                }`}
              >
                <span
                  className={`font-mono text-sm ${alerta ? "text-alerta" : "text-menta"}`}
                >
                  {indice + 1}
                </span>
                {paso.accion}
              </li>
            ))}
          </ol>
        </div>

        <div className="relative mx-auto flex flex-col items-center gap-2 lg:mx-0 lg:mr-44 lg:block">
          <div className="pz-actor relative z-[2] flex w-full max-w-[340px] flex-row-reverse items-end gap-3 lg:absolute lg:top-0 lg:left-0 lg:w-48 lg:max-w-none lg:flex-col lg:items-center">
            <div key={pasoActivo} className="pz-globo-ancla w-full">
              <div className="pz-globos pz-capas w-full">
                {pasos.map((paso) => (
                  <p
                    key={paso.zapDice}
                    className="pz-capa rounded-[20px] rounded-bl-md border border-borde bg-superficie/95 px-4 py-3 text-sm leading-snug text-texto shadow-[0_18px_40px_-18px_rgba(8,5,30,0.9)]"
                  >
                    {paso.zapDice}
                  </p>
                ))}
              </div>
            </div>
            <div className="pz-viaje w-16 shrink-0 lg:w-32">
              <div key={pasoActivo} className="pz-gesto">
                <div className="pz-tiembla">
                  <div className="pz-flota pz-capas">
                    {pasos.map((paso) => (
                      <div key={paso.zapDice} className="pz-capa">
                        <ZapMascota gesto={paso.gesto} movimiento={paso.movimiento} className="h-auto w-full" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Telefono pantallas={pasos.map((paso) => paso.pantalla)} />
        </div>
      </div>
    </section>
  );
}
