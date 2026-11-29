import { useEffect, useState } from "react";
import { zapActivado } from "@/app/_datos/activacion";

/** null hasta leer el navegador: así el servidor y el cliente pintan lo mismo al principio. */
export function useZapActivado(): boolean | null {
  const [activado, setActivado] = useState<boolean | null>(null);

  useEffect(() => {
    setActivado(zapActivado());
  }, []);

  return activado;
}
