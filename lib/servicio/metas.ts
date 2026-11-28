// Metas en el servicio: una meta activa, su progreso y el preview Pix. Lo apartado es una subcuenta SIMULADA
// de Belo Zap en USDC: suma solo cuando la propuesta queda "confirmada", una vez por propuesta.
import type { Centavos, EstadoMeta, Meta, Movimiento, NuevaMeta, PatronesFlujo, PreviewPixMeta, PropuestaReparto, Reglas } from "@/lib/contrato";
import { asegurarEntero } from "@/lib/dinero/centavos";
import { explicarMeta } from "@/lib/explicacion/metas";
import { calcularAporte, cobrosPorCalendario } from "@/lib/metas/aporte";
import { dia, diasEntre } from "@/lib/metas/fechas";
import { calcularPatrones } from "@/lib/metas/patrones";
import { previewPix } from "@/lib/metas/pix";
import { estadoDeMeta } from "@/lib/metas/progreso";
import type { MetaGuardada } from "@/lib/persistencia/estado";

export interface ContextoMetas {
  meta: () => MetaGuardada | undefined;
  fijarMeta: (m: MetaGuardada) => void;
  propuestas: () => Record<string, PropuestaReparto>;
  reglas: () => Reglas;
  movimientos: () => Promise<Movimiento[]>; // historial simulado: los cobros y la meta son simulados también en conectado
  ahora: () => number;
  nuevoId: (prefijo: string) => string;
  guardar: () => void;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MONTO_MAXIMO = 100_000_000; // USD 1.000.000

export class GestorMetas {
  constructor(private readonly c: ContextoMetas) {}

  private hoy(): string {
    return dia(new Date(this.c.ahora()).toISOString());
  }

  async patrones(): Promise<PatronesFlujo> {
    return calcularPatrones(await this.c.movimientos(), this.hoy());
  }

  async crear(datos: NuevaMeta): Promise<Meta> {
    const nombre = typeof datos?.nombre === "string" ? datos.nombre.trim() : "";
    if (nombre.length === 0 || nombre.length > 60) throw new RangeError("El nombre de la meta debe tener entre 1 y 60 caracteres");
    asegurarEntero(datos.monto, "El monto de la meta");
    if (datos.monto <= 0 || datos.monto > MONTO_MAXIMO) throw new RangeError("El monto de la meta debe ser mayor que 0 y como máximo USD 1.000.000");
    if (!FECHA.test(String(datos.fechaLimite)) || Number.isNaN(Date.parse(datos.fechaLimite))) {
      throw new RangeError("La fecha debe tener el formato AAAA-MM-DD");
    }
    // Se acepta desde hoy en UTC: en Latinoamérica de noche, el "mañana" local ya es "hoy" en UTC.
    if (diasEntre(this.hoy(), datos.fechaLimite) < 0) throw new RangeError("La fecha de la meta no puede estar en el pasado");
    if (await this.activa()) throw new Error("Ya tienes una meta activa: cancélala o cúmplela antes de crear otra");

    // El plan se fija hoy: los cobros simulados después no cambian el ritmo con que se calculó el aporte.
    const patrones = await this.patrones();
    const ritmo = { cobrosPorMes: patrones.cobrosPorMes, historialCorto: patrones.historialCorto };
    const meta: MetaGuardada = {
      id: this.c.nuevoId("meta"), nombre, monto: datos.monto, fechaLimite: datos.fechaLimite,
      creada: new Date(this.c.ahora()).toISOString(), cancelada: false, aportes: {},
      plan: { ...ritmo, cobrosPlaneados: cobrosPorCalendario(diasEntre(this.hoy(), datos.fechaLimite), ritmo) },
    };
    this.c.fijarMeta(meta);
    this.c.guardar();
    return this.vista(meta);
  }

  /** La meta no cancelada (activa o cumplida); null si no hay. */
  async obtener(): Promise<Meta | null> {
    const m = this.c.meta();
    return m && !m.cancelada ? this.vista(m) : null;
  }

  async cancelar(metaId: string): Promise<Meta> {
    const m = this.porId(metaId);
    if (!m.cancelada) {
      this.c.fijarMeta({ ...m, cancelada: true });
      this.c.guardar();
    }
    return this.vista(this.porId(metaId));
  }

  async previsualizarPix(metaId: string, clavePix: string): Promise<PreviewPixMeta> {
    const v = await this.vista(this.porId(metaId));
    if (v.estado !== "cumplida") throw new Error("El pago por Pix se ve cuando la meta está cumplida");
    return previewPix(v.id, String(clavePix ?? ""), v.apartado, this.c.ahora());
  }

  /** Lo que se propone apartar del próximo cobro, o undefined si no hay meta que necesite aporte. */
  async aporteParaCobro(): Promise<{ metaId: string; monto: Centavos } | undefined> {
    const v = await this.activa();
    return v && v.aportePorCobro > 0 ? { metaId: v.id, monto: v.aportePorCobro } : undefined;
  }

  /** Suma a la meta lo de cada propuesta confirmada, una sola vez (idempotente por id de propuesta). */
  registrarConfirmadas(): MetaGuardada | undefined {
    const m = this.c.meta();
    if (!m) return undefined;
    const aportes = { ...m.aportes };
    for (const p of Object.values(this.c.propuestas())) {
      if (p.metaId === m.id && p.estado === "confirmada" && p.reparto.meta > 0 && !(p.id in aportes)) aportes[p.id] = p.reparto.meta;
    }
    return { ...m, aportes };
  }

  private async activa(): Promise<Meta | null> {
    const v = await this.obtener();
    return v && v.estado !== "cumplida" ? v : null;
  }

  private porId(metaId: string): MetaGuardada {
    const m = this.c.meta();
    if (!m || m.id !== metaId) throw new Error(`No existe la meta ${metaId}`);
    return m;
  }

  private async vista(m: MetaGuardada): Promise<Meta> {
    const apartado = Object.values(m.aportes).reduce((s, x) => s + x, 0);
    const falta = Math.max(m.monto - apartado, 0);
    const patrones = await this.patrones();
    const hoy = this.hoy();
    const plan = m.plan ? { ...m.plan, cobrosHechos: Object.keys(m.aportes).length } : undefined;
    const aporte = calcularAporte({ falta, hoy, fechaLimite: m.fechaLimite, patrones, reglas: this.c.reglas(), plan });
    const estado: EstadoMeta = m.cancelada ? "cancelada" : estadoDeMeta({ monto: m.monto, apartado, creada: m.creada, fechaLimite: m.fechaLimite, hoy });
    const aportePorCobro = estado === "a_tiempo" || estado === "atrasada" ? aporte.aportePorCobro : 0;
    const datos = { nombre: m.nombre, monto: m.monto, apartado, falta, aportePorCobro, alcanzable: aporte.alcanzable, estado, fechaLimite: m.fechaLimite };
    return { id: m.id, creada: m.creada, ...datos, explicacion: explicarMeta({ ...datos, patrones: m.plan ? { ...patrones, ...m.plan } : patrones }), evidencia: patrones.evidencia };
  }
}
