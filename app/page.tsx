"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import escenarios from "@/data/escenarios.json";
import { AvisoCobro, type CobroSinPropuesta } from "@/components/cobro/AvisoCobro";
import { ListaMovimientos } from "@/components/inicio/ListaMovimientos";
import { InicioCargando } from "@/components/inicio/InicioCargando";
import { NavInferior } from "@/components/inicio/NavInferior";
import { EtiquetaModo } from "@/components/inicio/EtiquetaModo";
import { NotaConcepto } from "@/components/inicio/NotaConcepto";
import { SaldoTotal } from "@/components/inicio/SaldoTotal";
import { TarjetaBeloZap } from "@/components/inicio/TarjetaBeloZap";
import { TarjetaMeta } from "@/components/inicio/TarjetaMeta";
import { EstadoError } from "@/components/ui/EstadoError";
import { leerInicio } from "./_datos/inicio";
import { useAccion } from "./_hooks/useAccion";
import { useCarga } from "./_hooks/useCarga";

export default function Inicio() {
  const router = useRouter();
  const { carga, reintentar } = useCarga(leerInicio, "inicio");
  const cobro = useAccion();
  const [aviso, setAviso] = useState<CobroSinPropuesta | null>(null);

  async function simularCobro() {
    setAviso(null);
    const resultado = await cobro.ejecutar((servicio) =>
      servicio.simularCobro(escenarios.cobroDemo.monto),
    );
    if (!resultado) return;
    if (resultado.tipo === "propuesta") {
      router.push(`/propuesta/${resultado.propuesta.id}`);
    } else {
      setAviso(resultado);
    }
  }

  return (
    <>
      <main className="flex flex-col gap-8 px-5 pt-8 pb-8">
        {carga.estado === "cargando" && <InicioCargando />}
        {carga.estado === "error" && (
          <EstadoError mensaje={carga.mensaje} onReintentar={reintentar} />
        )}
        {carga.estado === "listo" && (
          <>
            <EtiquetaModo modo={carga.datos.modo} />
            <SaldoTotal saldos={carga.datos.saldos} />
          </>
        )}

        <TarjetaBeloZap
          onSimularCobro={simularCobro}
          simulando={cobro.enCurso}
          error={cobro.error}
        />

        {aviso && <AvisoCobro resultado={aviso} />}

        {carga.estado === "listo" && <TarjetaMeta meta={carga.datos.meta} />}

        {carga.estado === "listo" && (
          <ListaMovimientos movimientos={carga.datos.movimientos} />
        )}

        <NotaConcepto modo={carga.estado === "listo" ? carga.datos.modo : undefined} />
      </main>
      <NavInferior activa="Inicio" />
    </>
  );
}
