import { useEffect, useRef, useState } from "react";

/**
 * El scroll solo decide en qué paso está el escenario; las animaciones duran lo mismo sin importar
 * qué tan rápido se baje. Cada paso tiene un marcador invisible y gana el que cruza la mitad de la pantalla.
 */
export function usePasoActivo() {
  const seccion = useRef<HTMLElement>(null);
  const marcadores = useRef<(HTMLDivElement | null)[]>([]);
  const [paso, setPaso] = useState(1);
  const [activo, setActivo] = useState(false);

  useEffect(() => {
    const observarPaso = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) setPaso(Number((entrada.target as HTMLElement).dataset.paso));
        }
      },
      { rootMargin: "-49% 0px -49% 0px" },
    );
    const observarEntrada = new IntersectionObserver(
      ([entrada]) => setActivo(entrada.isIntersecting),
      { rootMargin: "0px 0px -35% 0px" },
    );

    marcadores.current.forEach((marcador) => marcador && observarPaso.observe(marcador));
    if (seccion.current) observarEntrada.observe(seccion.current);

    return () => {
      observarPaso.disconnect();
      observarEntrada.disconnect();
    };
  }, []);

  return { seccion, marcadores, paso, activo };
}

/** true mientras al menos la mitad del elemento se ve: sirve para despedir a Zap de la portada. */
export function useVisible<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const observador = new IntersectionObserver(([entrada]) => setVisible(entrada.isIntersecting), {
      threshold: 0.5,
    });
    if (ref.current) observador.observe(ref.current);
    return () => observador.disconnect();
  }, []);

  return { ref, visible };
}
