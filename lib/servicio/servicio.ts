// Servicio que implementa el contrato con la UI. Corre en el navegador; persiste en localStorage.
import escenarios from "@/data/escenarios.json";
import type { ApiBeloZap, Centavos, Meta, ModoConexion, NuevaMeta, OrigenPrecio, PatronesFlujo, PreviewPixMeta, Movimiento, PasoTraza, PropuestaReparto, Reglas, ResultadoCobro, RevisionEscudo, Saldos, OperacionAprobable } from "@/lib/contrato";
import type { ConexionBeloReal } from "@/lib/mcp/belo/remoto";
import { validarReglas } from "@/lib/dinero/reglas";
import { type DepsGranja, procesarCobroRapido } from "@/lib/granja/orquestador";
import type { ProveedorIa } from "@/lib/ia/tipos";
import { McpSimulado } from "@/lib/mcp/simulado";
import { RegistroIdempotente } from "@/lib/operaciones/idempotencia";
import type { Almacen } from "@/lib/persistencia/almacen";
import { cargarEstado, type EstadoApp, type Ejecucion, type FalloEnCola, guardarEstado } from "@/lib/persistencia/estado";
import { ejecutarAprobacion, aplicarEjecucion, revalidarAprobacion } from "./aprobacion";
import { GestorAprobacionBelo } from "./aprobacion-belo";
import { renovarCotizacionSiVencio } from "./cotizacion-vigente";
import { cancelar } from "./cancelacion";
import { GestorModo } from "./modo";
import { leerMovimientos, LIMITE_MOVIMIENTOS_DEFECTO, validarLimite } from "./movimientos";
import { GestorEnvios } from "./envios";
import { GestorPropuestasIa } from "./propuestas-ia";
import { resultadoSinPropuesta } from "./resultado-cobro";
import { GestorRevisiones } from "./revisiones";
import { GestorMetas } from "./metas";
import { leerSaldos, leerSaldosReales } from "./saldos";

export interface OpcionesServicio {
  almacen: Almacen;
  dormir?: (ms: number) => Promise<void>;
  reloj?: () => number; // para probar el vencimiento de 15 min del link de Belo
  nuevaLlave?: () => string;
  ia?: ProveedorIa; // opcional: interpreta pedidos y redacta; nunca decide sobre dinero
  beloReal?: ConexionBeloReal; // solo local: lee la cuenta real de Belo y cotiza; nunca confirma
}

export class ServicioBeloZap implements ApiBeloZap {
  readonly mcp: McpSimulado;
  private estado: EstadoApp;
  private readonly registro: RegistroIdempotente<Ejecucion>;
  private readonly revisiones: GestorRevisiones;
  private readonly textosIa: GestorPropuestasIa;
  private readonly envios: GestorEnvios;
  private readonly belo: GestorAprobacionBelo;
  private readonly modo: GestorModo;
  private readonly metas: GestorMetas;

  constructor(private readonly op: OpcionesServicio) {
    this.estado = cargarEstado(op.almacen);
    this.mcp = new McpSimulado(this.estado.belo, { ahora: op.reloj });
    this.registro = new RegistroIdempotente(this.estado.ejecuciones);
    const ctx = { estado: () => this.estado, deps: () => this.deps(), guardar: () => this.guardar() };
    this.revisiones = new GestorRevisiones(ctx);
    this.textosIa = new GestorPropuestasIa(ctx);
    this.belo = new GestorAprobacionBelo(ctx);
    this.modo = new GestorModo(op.beloReal);
    this.metas = new GestorMetas({
      meta: () => this.estado.meta,
      fijarMeta: (m) => { this.estado.meta = m; },
      propuestas: () => this.estado.propuestas,
      reglas: () => this.estado.reglas,
      movimientos: () => this.mcp.movimientos(),
      ahora: () => (op.reloj ?? Date.now)(),
      nuevoId: (p) => this.nuevoId(p),
      guardar: () => this.guardar(),
    });
    this.envios = new GestorEnvios({ ...ctx, registro: this.registro, completarRevision: (id) => this.revisiones.completar(id), dormir: op.dormir });
  }

  async obtenerReglas(): Promise<Reglas> { return { ...this.estado.reglas }; }

  async guardarReglas(r: Reglas): Promise<Reglas> {
    validarReglas(r); // lanza si son inválidas: los límites se validan en código
    this.estado.reglas = { ...r };
    this.guardar();
    return { ...r };
  }

  async simularCobro(montoUsd: Centavos): Promise<ResultadoCobro> {
    const { contraparte, canal } = escenarios.cobroDemo;
    const cobro = this.mcp.simularCobroEntrante(montoUsd, contraparte, canal as "deel");
    return this.proponer(cobro.id);
  }

  async aprobar(propuestaId: string, llave: string): Promise<PropuestaReparto> {
    await this.modo.asegurarQueSePuedeOperar();
    const p = this.propuesta(propuestaId);
    if (llave !== p.llaveIdempotencia) throw new Error("La llave no corresponde a esta propuesta");
    let cotizacionId: string | undefined;
    if (!this.registro.obtener(llave) && p.estado === "pendiente") {
      const r = await renovarCotizacionSiVencio({ estado: () => this.estado, mcp: this.mcp, guardar: () => this.guardar(), ahora: (this.op.reloj ?? Date.now)() }, propuestaId);
      if (r.reconfirmar) return this.copia(propuestaId); // cambió más de 2 %: la persona vuelve a aprobar
      cotizacionId = r.cotizacionId;
    }
    await this.registro.ejecutarUnaVez(llave, async () => {
      const actual = this.propuesta(propuestaId);
      if (actual.estado !== "pendiente") throw new Error(`La propuesta está ${actual.estado}, no se puede aprobar`);
      const ej = await ejecutarAprobacion(this.mcp, actual, this.op.dormir, cotizacionId);
      this.aplicar(propuestaId, ej, ej.estado === "esperando_aprobacion" ? `Andrea aprueba en Belo Zap; se pidió la conversión en Belo (${ej.transaccionId}) y espera el link de aprobación` : "Andrea aprueba");
      return ej;
    });
    this.guardar(); // la llave queda en el registro recién al resolver: persistirla también
    return this.copia(propuestaId);
  }

  /** Reintenta una operación desconocida con la misma llave (el MCP no la duplica). */
  async revalidar(propuestaId: string): Promise<PropuestaReparto> {
    const p = this.propuesta(propuestaId);
    if (p.estado !== "desconocida") return this.copia(propuestaId);
    const ej = await revalidarAprobacion(this.mcp, p, this.registro.obtener(p.llaveIdempotencia), this.op.dormir);
    if (ej.estado !== "desconocida") {
      this.registro.registrar(p.llaveIdempotencia, ej);
      this.aplicar(propuestaId, ej, "Revalida la operación");
    }
    return this.copia(propuestaId);
  }

  async rechazar(propuestaId: string): Promise<PropuestaReparto> {
    this.estado.propuestas[propuestaId] = cancelar(this.propuesta(propuestaId));
    this.traza(propuestaId, { agente: "persona", accion: "Andrea rechaza", resultado: "ok" });
    this.guardar();
    return this.copia(propuestaId);
  }

  /** "Ajustar": nuevas reglas, la propuesta anterior pasa a cancelada y sale una nueva con llave nueva. */
  async ajustar(propuestaId: string, reglas: Reglas): Promise<ResultadoCobro> {
    const anterior = this.propuesta(propuestaId);
    const cancelada = cancelar(anterior); // lanza si ya no está pendiente
    await this.guardarReglas(reglas);
    this.estado.propuestas[propuestaId] = cancelada;
    this.traza(propuestaId, { agente: "persona", accion: "Andrea ajusta las reglas", resultado: "ok" });
    this.guardar();
    return this.proponer(anterior.cobro.id);
  }

  async congelarTarjeta(): Promise<{ congelada: boolean }> {
    const { estado } = await this.mcp.congelarTarjetaSimulado(); // simulado: el MCP real no lo tiene
    this.guardar();
    return { congelada: estado === "congelada" };
  }

  // Escudo y textos de la IA (documentados en lib/contrato.ts)
  async revisarEnvio(texto: string): Promise<RevisionEscudo> { return this.revisiones.revisar(texto); }
  async completarRevision(id: string): Promise<RevisionEscudo> { return this.revisiones.completar(id); }
  async aprobarEnvio(id: string, llave: string): Promise<RevisionEscudo> {
    await this.modo.asegurarQueSePuedeOperar();
    return this.envios.aprobar(id, llave);
  }
  async rechazarEnvio(id: string): Promise<RevisionEscudo> { return this.envios.rechazar(id); }
  async completarPropuesta(id: string): Promise<PropuestaReparto> { return this.textosIa.completar(id); }
  async aprobarConCodigo(id: string, codigo: string): Promise<OperacionAprobable> { return this.belo.aprobarConCodigo(id, codigo); }
  async consultarOperacion(id: string): Promise<OperacionAprobable> { return this.belo.consultar(id); }

  // Lecturas instantáneas (sin IA ni Belo, salvo saldos y movimientos)
  async obtenerTraza(id: string): Promise<PasoTraza[]> { return structuredClone(this.estado.trazas[id] ?? []); }
  async obtenerSaldos(): Promise<Saldos> {
    return this.modo.leer((real) => leerSaldosReales(real, this.mcp), () => leerSaldos(this.mcp));
  }
  async obtenerMovimientos(limite: number = LIMITE_MOVIMIENTOS_DEFECTO): Promise<Movimiento[]> {
    validarLimite(limite); // un límite inválido es error de la UI, no de la conexión con Belo
    return this.modo.leer((real) => leerMovimientos(real, limite), () => leerMovimientos(this.mcp, limite));
  }
  async obtenerModo(): Promise<ModoConexion> { return this.modo.obtenerModo(); }
  async obtenerPatrones(): Promise<PatronesFlujo> { return this.metas.patrones(); }
  async crearMeta(datos: NuevaMeta): Promise<Meta> { return this.metas.crear(datos); }
  async obtenerMeta(): Promise<Meta | null> { return this.metas.obtener(); }
  async cancelarMeta(metaId: string): Promise<Meta> { return this.metas.cancelar(metaId); }
  async previsualizarPixMeta(metaId: string, clavePix: string): Promise<PreviewPixMeta> { return this.metas.previsualizarPix(metaId, clavePix); }
  async obtenerPropuesta(id: string): Promise<PropuestaReparto | undefined> { return this.estado.propuestas[id] ? this.copia(id) : undefined; }
  async obtenerRevision(id: string): Promise<RevisionEscudo | undefined> { const r = this.estado.revisiones[id]; return r ? structuredClone(r) : undefined; }

  colaFallos(): FalloEnCola[] { return structuredClone(this.estado.colaFallos); }

  private async proponer(cobroId: string): Promise<ResultadoCobro> {
    const origen = await this.usarPrecioReal();
    const aporteMeta = await this.metas.aporteParaCobro();
    const r = await procesarCobroRapido(cobroId, { ...this.deps(), aporteMeta }); // no espera a la IA
    if (r.tipo === "propuesta") {
      r.propuesta.origenCotizacion = origen;
      this.estado.propuestas[r.propuesta.id] = r.propuesta;
      this.estado.trazas[r.propuesta.id] = r.traza;
      if (r.cotizacion) this.estado.cotizaciones[r.propuesta.id] = r.cotizacion;
      this.guardar();
      this.textosIa.iniciar(r.propuesta.id);
      return { tipo: "propuesta", propuesta: structuredClone(r.propuesta) };
    }
    const operacionId = this.nuevoId("cob");
    this.estado.trazas[operacionId] = r.traza;
    this.guardar();
    return resultadoSinPropuesta(r, operacionId);
  }

  /**
   * En modo real, el cobro sigue simulado pero la cotización usa el precio real de Belo (preview de 1 USDC).
   * Si Belo no cotiza (por ejemplo 422 "sin saldo"), sigue con el precio simulado y lo marca: nunca se cuelga.
   */
  private async usarPrecioReal(): Promise<OrigenPrecio> {
    const precio = await this.modo.leer((real) => real.tasaUsdColt().catch(() => undefined), async () => undefined);
    if (!precio) return "simulada";
    this.mcp.cambiarPrecioSimulado(precio);
    return "real";
  }

  private aplicar(propuestaId: string, ej: Ejecucion, accion: string): void {
    const { propuesta, fallos } = aplicarEjecucion(this.propuesta(propuestaId), ej, this.estado.colaFallos);
    this.estado.propuestas[propuestaId] = propuesta;
    this.estado.colaFallos = fallos;
    this.traza(propuestaId, { agente: "persona", accion, resultado: ej.estado === "confirmada" || ej.estado === "esperando_aprobacion" ? "ok" : "riesgo" });
    this.guardar();
  }

  private deps(): DepsGranja {
    return {
      mcp: this.mcp,
      reglas: this.estado.reglas,
      ia: this.op.ia,
      nuevoId: (p) => this.nuevoId(p),
      nuevaLlave: this.op.nuevaLlave ?? (() => `idem_${crypto.randomUUID()}`),
    };
  }

  private nuevoId(prefijo: string): string {
    this.estado.contador += 1;
    return `${prefijo}_${String(this.estado.contador).padStart(3, "0")}`;
  }

  private propuesta(id: string): PropuestaReparto {
    const p = this.estado.propuestas[id];
    if (!p) throw new Error(`No existe la propuesta ${id}`);
    return p;
  }

  private copia(id: string): PropuestaReparto {
    return structuredClone(this.propuesta(id));
  }

  private traza(id: string, paso: PasoTraza): void {
    this.estado.trazas[id] = [...(this.estado.trazas[id] ?? []), paso];
  }

  private guardar(): void {
    const meta = this.metas.registrarConfirmadas(); // lo apartado suma al quedar "confirmada", una sola vez
    this.estado = { ...this.estado, belo: this.mcp.exportar(), ejecuciones: this.registro.exportar(), ...(meta ? { meta } : {}) };
    guardarEstado(this.op.almacen, this.estado);
  }
}
