"use client";

import { MarcaBeloZap } from "@/components/marca/Rayo";
import { Cierre } from "@/components/presentacion/Cierre";
import { Escenario } from "@/components/presentacion/Escenario";
import { Fundamentos } from "@/components/presentacion/Fundamentos";
import { Portada } from "@/components/presentacion/Portada";
import { escenarios } from "@/components/presentacion/escenarios";

// Cliente: las pantallas del teléfono son componentes reales de la app, y algunos usan estado.
export default function Presentacion() {
  return (
    <>
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center px-5 md:px-10">
          <MarcaBeloZap />
        </div>
      </header>
      <main>
        <Portada />
        {escenarios.map((escenario) => (
          <Escenario key={escenario.id} {...escenario} />
        ))}
        <Cierre />
        <Fundamentos />
      </main>
    </>
  );
}
