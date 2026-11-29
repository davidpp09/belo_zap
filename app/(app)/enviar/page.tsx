"use client";

import { useRouter } from "next/navigation";
import { CajaPedido } from "@/components/escudo/CajaPedido";
import { NavInferior } from "@/components/inicio/NavInferior";
import { Encabezado } from "@/components/ui/Encabezado";
import { useAccion } from "@/app/_hooks/useAccion";

export default function Enviar() {
  const router = useRouter();
  const revision = useAccion();

  async function revisar(texto: string) {
    const nueva = await revision.ejecutar((servicio) => servicio.revisarEnvio(texto));
    if (nueva) router.push(`/escudo/${nueva.id}`);
  }

  return (
    <>
      <main className="flex flex-col gap-8 px-5 pt-4 pb-8">
        <Encabezado />
        <CajaPedido onRevisar={revisar} revisando={revision.enCurso} error={revision.error} />
      </main>
      <NavInferior activa="Enviar" />
    </>
  );
}
