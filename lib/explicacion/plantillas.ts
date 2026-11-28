// Explicaciones de respaldo, deterministas. Solo usan números ya calculados por código.
// Nunca prometen rendimientos ni predicen el tipo de cambio.
import type { Centavos, PropuestaReparto } from "@/lib/contrato";
import { formatearColt, formatearUsd as usd } from "@/lib/dinero/formato";
import type { EvaluacionEnvio } from "@/lib/escudo/senales";

export function explicarPropuesta(p: Pick<PropuestaReparto, "cobro" | "reparto" | "fugaEvitada" | "faltaParaGastos">): string {
  const { impuestos, ahorro, convertir, libre } = p.reparto;
  const partes = [
    `Recibiste ${usd(p.cobro.monto)}. Según tus reglas, ${usd(impuestos)} quedan para impuestos y ${usd(ahorro)} de ahorro, los dos en USDC.`,
  ];
  if (convertir === 0) {
    partes.push(`Tus gastos del mes ya están cubiertos, así que no hace falta convertir nada; ${usd(libre)} quedan libres en USDC.`);
  } else if (libre === 0) {
    partes.push(`Te propongo convertir ${usd(convertir)} a COLt para tus gastos del mes; no queda saldo libre.`);
  } else {
    partes.push(`Te propongo convertir solo ${usd(convertir)} a COLt para tus gastos del mes; ${usd(libre)} quedan libres en USDC.`);
  }
  if (p.reparto.meta > 0) partes.push(`De lo que sobra, ${usd(p.reparto.meta)} van a tu meta, en tu cuenta de Belo Zap (USDC, simulada).`);
  if (p.faltaParaGastos > 0) partes.push(`Ojo: faltan ${usd(p.faltaParaGastos)} para tus gastos del mes.`);
  // Un hecho, no un costo: lo que no se convierte sigue en dólares en Belo. (fugaEvitada no se muestra.)
  const sigueEnDolares = p.cobro.monto - convertir;
  if (sigueEnDolares > 0) partes.push(`${usd(sigueEnDolares)} siguen en dólares en tu cuenta de Belo, listos para cuando los necesites.`);
  return partes.join(" ");
}

export function explicarConfirmada(p: PropuestaReparto): string {
  const conversion = p.reparto.convertir > 0
    ? `Se convirtieron ${usd(p.reparto.convertir)} y recibiste ${formatearColt(p.convertirEnColt)}.`
    : "No hizo falta convertir nada.";
  return `Listo: aprobaste el reparto de tu cobro de ${usd(p.cobro.monto)}. ${conversion} ` +
    `${usd(p.reparto.impuestos)} quedan para impuestos, ${usd(p.reparto.ahorro)} de ahorro` +
    (p.reparto.meta > 0 ? `, ${usd(p.reparto.meta)} para tu meta` : "") +
    ` y ${usd(p.reparto.libre)} libres, todo en USDC.`;
}

export const explicarDesconocida = () =>
  "No pudimos confirmar la operación porque se cortó la conexión. No la damos por fallida: la vamos a revalidar antes de hacer nada más.";

export const explicarFallida = (motivo: string) => `La operación no se hizo: ${motivo}. No se movió dinero.`;

export const explicarCancelada = () => "Rechazaste la propuesta. No se movió nada.";

export const explicarEsperandoAprobacion = () =>
  "Listo, lo pedí en Belo. Para terminar, abre el link de aprobación de Belo y confirma con el código que te llegó por correo. El link vence en 15 minutos; hasta entonces no se mueve nada.";

export const explicarCotizacionCambio = (antes: number, ahora: number) =>
  `La cotización de Belo cambió mientras tanto: ahora recibirías ${formatearColt(ahora)} (antes ${formatearColt(antes)}). Revisa los montos y toca Aprobar de nuevo para seguir.`;

export const explicarProcesando = () => "Aprobaste en Belo con tu código. Belo está procesando la operación.";

export const explicarLinkVencido = () => "El link de aprobación de Belo venció y no se movió nada. Si todavía lo quieres, pídelo de nuevo.";

export const explicarEnvioConfirmado = (monto: Centavos, destino: string) =>
  `Listo: enviaste ${usd(monto)} a ${destino}. Quedó registrado en tus movimientos.`;

export const explicarEnvioCancelado = () => "Rechazaste el envío. No se movió nada.";

export const explicarEnvioBloqueadoAlAprobar = (n: number) =>
  `No envié nada: con tus reglas actuales este envío rompe ${n} de tus reglas. Si no lo pediste tú, te recomiendo congelar tu tarjeta.`;

export const explicarBajoUmbral = (cobro: Centavos, umbral: Centavos) =>
  `Recibiste ${usd(cobro)}. Como es menor a tu umbral de ${usd(umbral)}, no propongo reparto: queda todo en USDC.`;

export const explicarEscalado = () =>
  "Encontré una diferencia entre lo que leí y la fuente, así que no propongo nada. Te lo paso para que lo revises.";

export function explicarEscudo(bloqueada: boolean, ev: EvaluacionEnvio, monto: Centavos | null, destino: string): string {
  if (monto === null) return "No pude entender el monto del pedido, así que no hice nada. No se movió dinero.";
  if (bloqueada) {
    const n = ev.reglasVioladas.length;
    const estafa = ev.senales.some((s) => s.tipo === "urgencia") ? " y tiene una señal clásica de estafa" : "";
    return `Frené este envío porque rompe ${n} de tus reglas${estafa}. No se movió nada. ` +
      "Si no lo pediste tú, te recomiendo congelar tu tarjeta.";
  }
  if (ev.senales.length === 0) return `Envío de ${usd(monto)} a ${destino}, a quien ya le enviaste antes. No hay alertas. ¿Lo apruebas?`;
  return `Envío de ${usd(monto)} a ${destino}. Ojo: ${ev.senales.map((s) => s.detalle).join(" ")} Revísalo antes de aprobar.`;
}
