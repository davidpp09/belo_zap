import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./presentacion.css";

export const metadata: Metadata = {
  title: "Belo Zap · Presentación",
  description: "Zap ordena cada cobro con tus reglas, frena estafas y te acerca a tus metas, dentro de Belo.",
};

export default function LayoutPresentacion({ children }: { children: ReactNode }) {
  return <div className="overflow-x-clip">{children}</div>;
}
