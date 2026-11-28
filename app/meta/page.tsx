"use client";

import { useState } from "react";
import type { Meta, NuevaMeta, PreviewPixMeta } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";
import { NavInferior } from "@/components/inicio/NavInferior";
import { CancelarMeta } from "@/components/meta/CancelarMeta";
import { FormularioMeta } from "@/components/meta/FormularioMeta";
import { MetaCargando } from "@/components/meta/MetaCargando";
import { PixMeta } from "@/components/meta/PixMeta";
import { ProgresoMeta } from "@/components/meta/ProgresoMeta";
import { ResumenPatrones } from "@/components/meta/ResumenPatrones";
import { Encabezado } from "@/components/ui/Encabezado";
import { EstadoError } from "@/components/ui/EstadoError";
import { leerMeta } from "../_datos/meta";
import { useAccion } from "../_hooks/useAccion";
import { useCarga } from "../_hooks/useCarga";

export default function PaginaMeta() {
  const { carga, reintentar, setCarga } = useCarga(leerMeta, "meta");
  const creacion = useAccion();
  const cancelacion = useAccion();
  const pix = useAccion();
  const [preview, setPreview] = useState<PreviewPixMeta | null>(null);
  const [cancelada, setCancelada] = useState<Meta | null>(null);

  async function crear(datos: NuevaMeta) {
    const meta = await creacion.ejecutar((servicio) => servicio.crearMeta(datos));
    if (!meta) return;
    setCancelada(null);
    setCarga({ estado: "listo", datos: { tipo: "activa", meta } });
  }

  async function cancelar(metaId: string) {
    const meta = await cancelacion.ejecutar((servicio) => servicio.cancelarMeta(metaId));
    if (!meta) return;
    setCancelada(meta);
    setPreview(null);
    reintentar();
  }

  async function previsualizar(metaId: string, clavePix: string) {
    setPreview(null);
    const nuevo = await pix.ejecutar((servicio) => servicio.previsualizarPixMeta(metaId, clavePix));
    if (nuevo) setPreview(nuevo);
  }

  const datos = carga.estado === "listo" ? carga.datos : null;
  const activa = datos?.tipo === "activa" ? datos.meta : null;
  const patrones = datos?.tipo === "sin_meta" ? datos.patrones : null;

  return (
    <>
      <main className="flex flex-col gap-8 px-5 pt-4 pb-8">
        <Encabezado />

        {carga.estado === "cargando" && <MetaCargando />}
        {carga.estado === "error" && <EstadoError mensaje={carga.mensaje} onReintentar={reintentar} />}

        {cancelada && carga.estado !== "cargando" && (
          <p role="status" className="rounded-control border border-borde px-4 py-3 text-sm text-texto-suave">
            Cancelaste «{cancelada.nombre}».{" "}
            {cancelada.apartado > 0 && `Lo apartado (${formatearUsd(cancelada.apartado)}) quedó en USDC.`}
          </p>
        )}

        {patrones && (
          <>
            <ResumenPatrones patrones={patrones} />
            <FormularioMeta onCrear={crear} creando={creacion.enCurso} error={creacion.error} />
          </>
        )}

        {activa && (
          <>
            <ProgresoMeta meta={activa} />
            {activa.estado === "cumplida" && (
              <PixMeta
                preview={preview}
                onPrevisualizar={(clave) => previsualizar(activa.id, clave)}
                previsualizando={pix.enCurso}
                error={pix.error}
              />
            )}
            <CancelarMeta
              apartado={activa.apartado}
              onCancelar={() => cancelar(activa.id)}
              cancelando={cancelacion.enCurso}
            />
            {cancelacion.error && (
              <p role="alert" className="text-center text-sm text-alerta">
                {cancelacion.error}
              </p>
            )}
          </>
        )}
      </main>
      <NavInferior activa="Inicio" />
    </>
  );
}
