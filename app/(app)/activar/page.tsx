"use client";

import { useEffect, useState } from "react";
import type { Reglas } from "@/lib/contrato";
import { Bienvenida } from "@/components/activar/Bienvenida";
import { FormularioReglas } from "@/components/activar/FormularioReglas";
import { ZapActivo } from "@/components/activar/ZapActivo";
import { Encabezado } from "@/components/ui/Encabezado";
import { EstadoError } from "@/components/ui/EstadoError";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { marcarZapActivado } from "@/app/_datos/activacion";
import { useAccion } from "@/app/_hooks/useAccion";
import { useCarga } from "@/app/_hooks/useCarga";
import { useZapActivado } from "@/app/_hooks/useZapActivado";

type Paso = "bienvenida" | "reglas" | "listo";

export default function Activar() {
  const activado = useZapActivado();
  const { carga, reintentar } = useCarga((servicio) => servicio.obtenerReglas(), "reglas");
  const guardado = useAccion();
  const [paso, setPaso] = useState<Paso | null>(null);
  const [reglasGuardadas, setReglasGuardadas] = useState<Reglas | null>(null);

  // Quien ya activó a Zap viene a editar sus reglas: se salta la bienvenida.
  useEffect(() => {
    if (activado !== null) setPaso((actual) => actual ?? (activado ? "reglas" : "bienvenida"));
  }, [activado]);

  async function guardar(reglas: Reglas) {
    const nuevas = await guardado.ejecutar((servicio) => servicio.guardarReglas(reglas));
    if (!nuevas) return;
    marcarZapActivado();
    setReglasGuardadas(nuevas);
    setPaso("listo");
    window.scrollTo({ top: 0 });
  }

  return (
    <main className="flex flex-col gap-8 px-5 pt-4 pb-10">
      <Encabezado />

      {paso === null && <Esqueleto className="h-80 w-full rounded-panel" />}

      {paso === "bienvenida" && <Bienvenida onEmpezar={() => setPaso("reglas")} />}

      {paso === "reglas" && (
        <section aria-labelledby="titulo-reglas" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 id="titulo-reglas" className="text-2xl font-bold tracking-tight text-texto">
              {activado ? "Tus reglas" : "Tus reglas para Zap"}
            </h1>
            <p className="text-sm text-texto-suave">
              Con esto reparto cada cobro y decido qué frenar. Ya vienen unas sugeridas: ajústalas a tu medida.
            </p>
          </div>

          {carga.estado === "cargando" && <Esqueleto className="h-96 w-full rounded-panel" />}
          {carga.estado === "error" && <EstadoError mensaje={carga.mensaje} onReintentar={reintentar} />}
          {carga.estado === "listo" && (
            <FormularioReglas
              reglas={carga.datos}
              textoBoton={activado ? "Guardar reglas" : "Activar Zap"}
              onGuardar={guardar}
              guardando={guardado.enCurso}
              error={guardado.error}
            />
          )}
        </section>
      )}

      {paso === "listo" && reglasGuardadas && <ZapActivo reglas={reglasGuardadas} />}
    </main>
  );
}
