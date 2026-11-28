import { Snowflake } from "lucide-react";
import type { RevisionEscudo } from "@/lib/contrato";
import { Zap } from "@/components/marca/Zap";
import { Boton } from "@/components/ui/Boton";
import { TextoIa } from "@/components/ui/TextoIa";
import { CitaPedido } from "./CitaPedido";
import { ListaSenales } from "./ListaSenales";

interface Props {
  revision: RevisionEscudo;
  redactando: boolean;
  onCongelar: () => void;
  congelando: boolean;
  congelada: boolean;
  onFuiYo: () => void;
}

export function AlertaEscudo({ revision, redactando, onCongelar, congelando, congelada, onFuiYo }: Props) {
  return (
    <section role="alert" className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 rounded-panel border border-alerta/50 bg-superficie p-5">
        <div className="flex items-center gap-3 text-alerta">
          <Zap estado="alerta" className="h-10 w-10" />
          <h1 className="text-base font-bold">Frené este envío</h1>
        </div>
        <CitaPedido texto={revision.pedido.textoOriginal} />
        <ListaSenales senales={revision.senales} />
        <TextoIa texto={revision.explicacion} redactando={redactando} className="text-sm text-texto" />
      </div>

      {revision.puedeCongelarTarjeta && (
        congelada ? (
          <p role="status" className="flex items-center justify-center gap-2 text-sm text-menta">
            <Snowflake size={20} strokeWidth={1.5} aria-hidden />
            Tarjeta congelada (simulado)
          </p>
        ) : (
          <Boton onClick={onCongelar} cargando={congelando}>
            Congelar tarjeta
          </Boton>
        )
      )}
      <Boton variante="texto" onClick={onFuiYo}>
        Fui yo, revisar
      </Boton>
    </section>
  );
}
