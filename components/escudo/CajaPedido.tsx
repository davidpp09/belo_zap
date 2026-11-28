import { useState } from "react";
import escenarios from "@/data/escenarios.json";
import { Boton } from "@/components/ui/Boton";

const ejemplos = [
  { etiqueta: "Envío a mamá", texto: escenarios.pedidoLegitimo.texto },
  { etiqueta: "Pedido urgente", texto: escenarios.pedidoEstafa.texto },
];

interface Props {
  onRevisar: (texto: string) => void;
  revisando: boolean;
  error: string | null;
}

export function CajaPedido({ onRevisar, revisando, error }: Props) {
  const [texto, setTexto] = useState("");
  const vacio = texto.trim() === "";

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (!vacio) onRevisar(texto);
      }}
    >
      <label htmlFor="pedido" className="text-xl font-bold text-texto">
        ¿Qué quieres enviar?
      </label>
      <textarea
        id="pedido"
        rows={3}
        maxLength={500}
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        placeholder="Por ejemplo: mandale 300 a mi mamá"
        className="resize-none rounded-control border border-borde bg-superficie p-4 text-base text-texto placeholder:text-texto-suave focus:border-acento focus:outline-none"
      />

      <div className="flex flex-wrap gap-2">
        {ejemplos.map((ejemplo) => (
          <button
            key={ejemplo.etiqueta}
            type="button"
            onClick={() => setTexto(ejemplo.texto)}
            className="rounded-full border border-borde px-3 py-1.5 text-sm text-texto-suave hover:bg-superficie"
          >
            {ejemplo.etiqueta}
          </button>
        ))}
      </div>

      <Boton type="submit" disabled={vacio} cargando={revisando}>
        Revisar envío
      </Boton>
      {error && (
        <p role="alert" className="text-sm text-alerta">
          {error}
        </p>
      )}
    </form>
  );
}
