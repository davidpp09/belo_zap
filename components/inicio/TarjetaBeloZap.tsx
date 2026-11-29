import { MarcaBeloZap } from "@/components/marca/Rayo";
import { Zap } from "@/components/marca/Zap";
import { Boton, BotonEnlace } from "@/components/ui/Boton";

interface Props {
  onSimularCobro: () => void;
  simulando: boolean;
  error: string | null;
}

export function TarjetaBeloZap({ onSimularCobro, simulando, error }: Props) {
  return (
    <section
      aria-labelledby="titulo-belo-zap"
      className="flex flex-col gap-5 rounded-panel border border-borde bg-superficie p-5"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <MarcaBeloZap />
          <Zap estado="tranquilo" className="h-11 w-11" />
        </div>
        <h2 id="titulo-belo-zap" className="text-xl font-bold text-texto">
          Tu nómina propia
        </h2>
        <p className="text-sm text-texto-suave">
          Cuando entra un cobro, te propone cuánto apartar para impuestos, ahorro y
          gastos. No se mueve nada hasta que apruebes.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <Boton onClick={onSimularCobro} cargando={simulando}>
          Simular cobro
        </Boton>
        <BotonEnlace href="/activar" variante="texto">
          Tus reglas
        </BotonEnlace>
      </div>

      {error && (
        <p role="alert" className="text-sm text-alerta">
          {error}
        </p>
      )}
    </section>
  );
}
