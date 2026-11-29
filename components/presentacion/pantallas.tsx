import type { Meta, PreviewPixMeta, PropuestaReparto, RevisionEscudo } from "@/lib/contrato";
import escenas from "@/app/presentacion/_datos/escenas.json";
import { TarjetaAprobacion } from "@/components/aprobacion/TarjetaAprobacion";
import { AlertaEscudo } from "@/components/escudo/AlertaEscudo";
import { CitaPedido } from "@/components/escudo/CitaPedido";
import { BarraAvance } from "@/components/meta/BarraAvance";
import { EstadoMetaChip } from "@/components/meta/EstadoMetaChip";
import { PixMeta } from "@/components/meta/PixMeta";
import { ProgresoMeta } from "@/components/meta/ProgresoMeta";
import { DetallePropuesta } from "@/components/propuesta/DetallePropuesta";
import { ResultadoPropuesta } from "@/components/propuesta/ResultadoPropuesta";
import { Boton } from "@/components/ui/Boton";
import { Monto } from "@/components/ui/Monto";
import { TextoIa } from "@/components/ui/TextoIa";

// Salen de correr el servicio real (crear meta, simular cobro, aprobar, revisar envío): no hay cifras inventadas.
const pendiente = escenas.pendiente as PropuestaReparto;
const esperando = escenas.esperando as PropuestaReparto;
const confirmada = escenas.confirmada as PropuestaReparto;
const estafa = escenas.estafa as RevisionEscudo;
const metaNueva = escenas.metaNueva as Meta;
const metaEnCurso = escenas.metaEnCurso as Meta;
const metaCumplida = escenas.metaCumplida as Meta;
const pix = escenas.pix as PreviewPixMeta;

const nada = () => {};

export function PantallaPropuesta() {
  return (
    <div className="flex flex-col gap-6">
      <DetallePropuesta propuesta={pendiente} redactando={false} />
      <Boton onClick={nada}>Aprobar</Boton>
    </div>
  );
}

export function PantallaAprobacion() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-xl font-bold text-texto">Aprueba en Belo</p>
        <p className="text-sm text-texto-suave">
          Tu agente te pide aprobar esta operación con el código que te llegó por correo.
        </p>
      </div>
      <TarjetaAprobacion aprobacion={esperando.aprobacionBelo!} />
      <p className="rounded-control border border-borde px-4 py-3 text-sm text-texto-suave">
        Correo de Belo (simulado): tu código es{" "}
        <span className="font-mono text-texto">{esperando.aprobacionBelo!.codigoDemo}</span>
      </p>
      <Boton onClick={nada}>Aprobar en Belo</Boton>
    </div>
  );
}

export function PantallaConfirmada() {
  return <ResultadoPropuesta propuesta={confirmada} onRevalidar={nada} revalidando={false} />;
}

export function PantallaPedido() {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-xl font-bold text-texto">¿Qué quieres enviar?</p>
      <div className="flex flex-col gap-4 rounded-panel bg-superficie p-5">
        <CitaPedido texto={estafa.pedido.textoOriginal} />
        <TextoIa texto="Estoy revisando el destino, tu límite y el tono del mensaje." redactando />
      </div>
    </div>
  );
}

export function PantallaEscudo() {
  return (
    <AlertaEscudo
      revision={estafa}
      redactando={false}
      onCongelar={nada}
      congelando={false}
      congelada={false}
      onFuiYo={nada}
    />
  );
}

export function PantallaMeta({ etapa }: { etapa: "nueva" | "en_curso" }) {
  return <ProgresoMeta meta={etapa === "nueva" ? metaNueva : metaEnCurso} />;
}

export function PantallaMetaCumplida() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <EstadoMetaChip estado={metaCumplida.estado} />
        <p className="text-xl font-bold text-texto">{metaCumplida.nombre}</p>
        <Monto moneda="USDC" valor={metaCumplida.apartado} tamano="mediano" tono="menta" />
        <BarraAvance apartado={metaCumplida.apartado} monto={metaCumplida.monto} />
      </div>
      <PixMeta preview={pix} onPrevisualizar={nada} previsualizando={false} error={null} />
    </div>
  );
}
