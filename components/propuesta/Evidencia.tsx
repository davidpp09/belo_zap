export function Evidencia({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;

  return (
    <p className="text-xs text-texto-suave">
      Los números salen de{" "}
      <span className="font-mono text-texto">{ids.join(" · ")}</span>
    </p>
  );
}
