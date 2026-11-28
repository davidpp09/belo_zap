export interface PartesMonto {
  moneda: string;
  entero: string;
  decimales?: string;
}

/** "USD 4.158,10" → { moneda: "USD", entero: "4.158", decimales: "10" }. Solo parte texto ya formateado. */
export function partirMonto(formateado: string): PartesMonto {
  const [moneda, cifra = ""] = formateado.split(" ");
  const [entero, decimales] = cifra.split(",");
  return { moneda, entero, decimales };
}
