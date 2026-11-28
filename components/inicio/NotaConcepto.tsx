import type { ModoConexion } from "@/lib/contrato";

export function NotaConcepto({ modo }: { modo?: ModoConexion }) {
  const texto = modo?.modo === "real"
    ? "Concepto de integración en la app de Belo · saldos reales: nada se mueve sin tu aprobación"
    : "Concepto de integración en la app de Belo · datos simulados";

  return <p className="text-center text-xs text-texto-suave">{texto}</p>;
}
