import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MarcaBeloZap } from "@/components/marca/Rayo";

export function Encabezado({ volverA = "/" }: { volverA?: string }) {
  return (
    <header className="flex items-center justify-between">
      <Link
        href={volverA}
        aria-label="Volver"
        className="-ml-2 flex h-10 w-10 items-center justify-center rounded-control text-texto hover:bg-superficie"
      >
        <ArrowLeft size={20} strokeWidth={1.5} aria-hidden />
      </Link>
      <MarcaBeloZap />
    </header>
  );
}
