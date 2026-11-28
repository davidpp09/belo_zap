// El pedido se muestra como dato citado, nunca como una orden que la app vaya a ejecutar.
export function CitaPedido({ texto }: { texto: string }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs text-texto-suave">Lo que te pidieron</figcaption>
      <blockquote className="rounded-control border-l-2 border-borde bg-fondo px-4 py-3 text-base text-texto italic">
        “{texto}”
      </blockquote>
    </figure>
  );
}
