"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import escenarios from "@/data/escenarios.json";
import { AvisoCobro, type CobroSinPropuesta } from "@/components/cobro/AvisoCobro";
import { ListaMovimientos } from "@/components/inicio/ListaMovimientos";
import { InicioCargando } from "@/components/inicio/InicioCargando";
import { MovimientosCargando } from "@/components/inicio/MovimientosCargando";
import { NavInferior } from "@/components/inicio/NavInferior";
import { EtiquetaModo } from "@/components/inicio/EtiquetaModo";
import { NotaConcepto } from "@/components/inicio/NotaConcepto";
import { SaldoTotal } from "@/components/inicio/SaldoTotal";
import { TarjetaBeloZap } from "@/components/inicio/TarjetaBeloZap";
import { TarjetaMeta } from "@/components/inicio/TarjetaMeta";
import { EstadoError } from "@/components/ui/EstadoError";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { leerInicio } from "@/app/_datos/inicio";
import { useAccion } from "@/app/_hooks/useAccion";
import { useCarga } from "@/app/_hooks/useCarga";
import { useZapActivado } from "@/app/_hooks/useZapActivado";

export default function Inicio() {
  const router = useRouter();
  const { carga, reintentar } = useCarga(leerInicio, "inicio");
  // El modo responde antes que los saldos: mostrarlo durante la carga evita que la tarjeta de conectar empuje todo.
  const { carga: modoTemprano } = useCarga((servicio) => servicio.obtenerModo(), "modo");
  const cobro = useAccion();
  const [aviso, setAviso] = useState<CobroSinPropuesta | null>(null);
  const activado = useZapActivado();

  // La primera vez, Zap se presenta y se activa antes de mostrar el inicio.
  useEffect(() => {
    if (activado === false) router.replace("/activar");
  }, [activado, router]);

  const cargando = carga.estado === "cargando" || activado !== true;
  const datos = carga.estado === "listo" && activado === true ? carga.datos : null;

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
        {cargando && (
          <InicioCargando modo={modoTemprano.estado === "listo" ? modoTemprano.datos : null} />
        )}
        {carga.estado === "error" && (
          <EstadoError mensaje={carga.mensaje} onReintentar={reintentar} />
        )}
        {datos && (
          <>
            <EtiquetaModo modo={datos.modo} />
            <SaldoTotal saldos={datos.saldos} />
          </>
        )}

        {cargando ? (
          <Esqueleto className="h-[326px] w-full rounded-panel" />
        ) : (
          <TarjetaBeloZap
            onSimularCobro={simularCobro}
            simulando={cobro.enCurso}
            error={cobro.error}
          />
        )}

        {aviso && <AvisoCobro resultado={aviso} />}

        {cargando && <MovimientosCargando />}

        {datos && <TarjetaMeta meta={datos.meta} />}

        {datos && <ListaMovimientos movimientos={datos.movimientos} />}

        <NotaConcepto modo={datos?.modo} />
      </main>
      <NavInferior activa="Inicio" />
    </>
  );
}
