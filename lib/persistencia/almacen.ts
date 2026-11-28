// Dónde vive el estado: localStorage en el navegador, memoria en tests o en el servidor.

export interface Almacen {
  leer(): string | null;
  escribir(valor: string): void;
  borrar(): void;
}

export const CLAVE_ESTADO = "belozap:v1";

type StorageMinimo = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function almacenMemoria(): Almacen {
  let valor: string | null = null;
  return {
    leer: () => valor,
    escribir: (v) => { valor = v; },
    borrar: () => { valor = null; },
  };
}

export function almacenLocalStorage(storage: StorageMinimo | undefined, clave = CLAVE_ESTADO): Almacen {
  if (!storage) return almacenMemoria();
  return {
    leer: () => storage.getItem(clave),
    escribir: (v) => storage.setItem(clave, v),
    borrar: () => storage.removeItem(clave),
  };
}
