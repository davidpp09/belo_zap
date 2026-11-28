import { MarcaBeloZap } from "@/components/marca/Rayo";
import { Boton } from "@/components/ui/Boton";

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
        <MarcaBeloZap />
        <h2 id="titulo-belo-zap" className="text-xl font-bold text-texto">
          Tu nómina propia
        </h2>
        <p className="text-sm text-texto-suave">
          Cuando entra un cobro, te propone cuánto apartar para impuestos, ahorro y
          gastos. No se mueve nada hasta que apruebes.
        </p>
      </div>

      <Boton onClick={onSimularCobro} cargando={simulando}>
        Simular cobro
      </Boton>

      {error && (
        <p role="alert" className="text-sm text-alerta">
          {error}
        </p>
      )}
    </section>
  );
}
