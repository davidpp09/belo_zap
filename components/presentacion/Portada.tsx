"use client";

import { ArrowDown, ArrowUpRight } from "lucide-react";
import { ZapMascota } from "@/components/marca/ZapMascota";
import { useVisible } from "./usePasoActivo";

const boton =
  "inline-flex h-13 items-center gap-2 rounded-full px-6 text-base font-medium transition-transform duration-150 active:scale-[0.98]";

export function Portada() {
  const { ref, visible } = useVisible<HTMLElement>();

  return (
    <section
      ref={ref}
      data-visible={visible ? "si" : "no"}
      aria-labelledby="portada-titulo"
      className="pz-portada relative mx-auto grid min-h-[100dvh] max-w-[1200px] grid-cols-1 items-center gap-10 px-5 pt-24 pb-16 md:px-10 lg:grid-cols-[1.4fr_0.6fr]"
    >
      <div className="flex flex-col gap-8">
        <p className="text-sm font-medium tracking-[0.18em] text-menta uppercase">Hackathon 30X · Reto Belo</p>
        <h1 id="portada-titulo" className="text-4xl leading-[1.05] font-bold tracking-tight text-texto md:text-5xl lg:text-[3.6rem]">
          Cada cobro, en orden.
          <span className="block text-menta">Y tu plata se queda en Belo.</span>
        </h1>
        <p className="max-w-[34rem] text-lg leading-relaxed text-texto-suave md:text-xl">
          Zap reparte cada cobro con tus reglas, frena estafas y te acerca a tus metas. Nada se mueve sin tu aprobación.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href="#reparto" className={`${boton} bg-menta text-fondo`}>
            Ver cómo funciona
            <ArrowDown size={18} strokeWidth={2} aria-hidden />
          </a>
          <a href="/" className={`${boton} border border-borde text-texto hover:border-menta/60`}>
            Probar la app
            <ArrowUpRight size={18} strokeWidth={2} aria-hidden />
          </a>
        </div>
      </div>

      <div className="relative flex flex-col items-center gap-5 lg:items-end">
        <div aria-hidden className="absolute top-1/2 left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(53,224,176,0.16),transparent_65%)]" />
        <div className="pz-despedida relative flex flex-col items-center gap-5">
          <p className="rounded-[20px] rounded-br-md border border-borde bg-superficie px-5 py-3 text-base text-texto">
            ¡Hola! Soy Zap. Te muestro cómo cuido tu plata.
          </p>
          <div className="pz-flota w-40 md:w-64">
            <ZapMascota gesto="hablando" saludando className="h-auto w-full" />
          </div>
        </div>
      </div>
    </section>
  );
}
