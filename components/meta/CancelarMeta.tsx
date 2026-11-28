import { useState } from "react";
import type { Centavos } from "@/lib/contrato";
import { formatearMoneda } from "@/lib/dinero/formato";
import { Boton } from "@/components/ui/Boton";

interface Props {
  apartado: Centavos;
  onCancelar: () => void;
  cancelando: boolean;
}

export function CancelarMeta({ apartado, onCancelar, cancelando }: Props) {
  const [confirmando, setConfirmando] = useState(false);

  if (!confirmando) {
    return (
      <Boton variante="texto" onClick={() => setConfirmando(true)}>
        Cancelar meta
      </Boton>
    );
  }

  return (
    <div role="group" aria-label="Confirmar cancelación" className="flex flex-col gap-3 rounded-panel border border-borde p-4">
      <p className="text-sm text-texto">
        {apartado > 0
          ? `Lo apartado (${formatearMoneda(apartado, "USDC")}) queda en tu saldo.`
          : "Todavía no apartaste nada: no se mueve plata."}{" "}
        ¿La cancelamos?
      </p>
      <Boton variante="secundario" onClick={onCancelar} cargando={cancelando}>
        Sí, cancelar
      </Boton>
      <Boton variante="texto" onClick={() => setConfirmando(false)} disabled={cancelando}>
        No, seguir
      </Boton>
    </div>
  );
}
