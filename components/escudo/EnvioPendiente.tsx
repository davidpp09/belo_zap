import type { RevisionEscudo } from "@/lib/contrato";
import type { EstadoModo } from "@/app/_hooks/useModo";
import { AprobarSegunModo } from "@/components/ui/AprobarSegunModo";
import { Boton } from "@/components/ui/Boton";
import { Monto } from "@/components/ui/Monto";
import { TextoIa } from "@/components/ui/TextoIa";
import { CitaPedido } from "./CitaPedido";

interface Props {
  revision: RevisionEscudo;
  redactando: boolean;
  onAprobar: () => void;
  onRechazar: () => void;
  aprobando: boolean;
  rechazando: boolean;
  error: string | null;
  modo: EstadoModo;
}

export function EnvioPendiente(props: Props) {
  const { revision, redactando, aprobando, rechazando, error } = props;
  const ocupado = aprobando || rechazando;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-texto-suave">Enviar a</p>
        <h1 className="truncate text-xl font-bold text-texto">{revision.pedido.destino}</h1>
      </div>
      <Monto moneda="USD" valor={revision.pedido.monto} />

      <div className="flex flex-col gap-4 rounded-panel bg-superficie p-5">
        <CitaPedido texto={revision.pedido.textoOriginal} />
        <TextoIa texto={revision.explicacion} redactando={redactando} className="text-sm text-texto" />
      </div>

      <div className="flex flex-col gap-3">
        <AprobarSegunModo
          modo={props.modo}
          onAprobar={props.onAprobar}
          aprobando={aprobando}
          textoCargando="Enviando…"
          disabled={ocupado}
        />
        <Boton variante="texto" onClick={props.onRechazar} cargando={rechazando} disabled={ocupado}>
          Rechazar
        </Boton>
        {error && (
          <p role="alert" className="text-center text-sm text-alerta">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
