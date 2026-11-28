// Ayudas para los tests: llevan una operación por todo el flujo real de Belo
// (aprobar en Belo Zap → link con código del correo → consultar hasta success).
import type { PropuestaReparto, RevisionEscudo } from "@/lib/contrato";
import type { ServicioBeloZap } from "./servicio";

export async function aprobarHastaConfirmar(svc: ServicioBeloZap, p: PropuestaReparto): Promise<PropuestaReparto> {
  const esperando = await svc.aprobar(p.id, p.llaveIdempotencia);
  const codigo = esperando.aprobacionBelo?.codigoDemo;
  if (esperando.estado !== "esperando_aprobacion" || !codigo) return esperando;
  await svc.aprobarConCodigo(p.id, codigo);
  const r = await svc.consultarOperacion(p.id);
  if (r.tipo !== "propuesta") throw new Error("se esperaba una propuesta");
  return r.propuesta;
}

export async function aprobarEnvioHastaConfirmar(svc: ServicioBeloZap, r: RevisionEscudo): Promise<RevisionEscudo> {
  const esperando = await svc.aprobarEnvio(r.id, r.llaveIdempotencia);
  const codigo = esperando.aprobacionBelo?.codigoDemo;
  if (esperando.estado !== "esperando_aprobacion" || !codigo) return esperando;
  await svc.aprobarConCodigo(r.id, codigo);
  const op = await svc.consultarOperacion(r.id);
  if (op.tipo !== "envio") throw new Error("se esperaba un envío");
  return op.revision;
}
