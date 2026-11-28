import { useEffect, useState } from "react";

export function useCuentaRegresiva(venceEn: string) {
  const fin = new Date(venceEn).getTime();
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, []);

  const restanteMs = fin - ahora;
  return { restanteMs, vencido: restanteMs <= 0 };
}
