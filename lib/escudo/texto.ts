/** Minúsculas y sin tildes, para comparar texto libre con reglas fijas. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
