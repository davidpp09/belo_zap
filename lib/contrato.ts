// Contrato compartido entre la lógica (rama mcp-logica) y la UI (rama ui-ux).
// Si algo aquí cambia, se acuerda entre los dos y se cambia primero en main.
// Montos en USD/USDC: CENTAVOS enteros (USD 1.200,00 = 120000). En COLt: unidades enteras.
// En las otras monedas locales (MEXt, ARGt…): centésimos enteros (MEXt 100,00 = 10000).
// Imita el MCP real de Belo (docs/mcp-real.md): la conversión es USDC → COLt.

export type Centavos = number;
/** Stablecoins de Belo con 2 decimales que la cuenta real puede traer (además de USDC y COLt). */
export type MonedaLocal = "MEXt" | "ARGt" | "BRAt" | "CHLt" | "BOLt" | "PERt" | "USDT";
export type Moneda = "USD" | "USDC" | "COLt" | MonedaLocal;

/** COLt enteros: stablecoin del peso colombiano en Belo (1 COLt = 1 peso). */
export type Colt = number;

/** Reglas que define la persona (pantalla 1). */
export interface Reglas {
  umbralCobro: Centavos;            // aplicar reparto desde este cobro
  impuestosPct: number;             // 25 = 25 %
  ahorroPct: number;                // 15 = 15 %
  gastosFijosMes: Centavos;         // a cubrir en COLt (pesos)
  escudoMaxDestinoNuevo: Centavos;  // salida máxima a un destino sin historial
  escudoUrgencia: boolean;          // revisión reforzada si el pedido trae urgencia
  spreadSimuladoPct: number;        // 1.5 = 1,5 % (solo para calcular la fuga evitada)
}

export type EstadoOperacion =
  | "creada"
  | "pendiente"     // esperando que la persona apruebe en Belo Zap
  | "esperando_aprobacion" // pedida en Belo: falta el link de aprobación con el código del correo (vence en 15 min)
  | "procesando"    // aprobada en Belo; la operación se está liquidando
  | "confirmada"
  | "fallida"
  | "cancelada"     // la persona rechazó, o venció el link de aprobación sin mover nada
  | "desconocida"   // error de conexión: se revalida, no se da por fallida
  | "bloqueada";    // el escudo la frenó

/** Un movimiento de la cuenta (sale de belo_list_transactions). */
export interface Movimiento {
  id: string;
  fecha: string;          // ISO 8601
  tipo: "cobro" | "envio" | "conversion" | "pago_tarjeta";
  monto: Centavos;
  moneda: Moneda;
  contraparte: string;    // "Cliente Studio NY", "Mamá", "Netflix"…
  canal?: "deel" | "ach" | "belotag" | "tarjeta" | "transferencia";
}

/** Saldo de una moneda (sale de belo_get_balances). La moneda define la unidad del monto. */
export type Saldo =
  | { moneda: "USDC"; disponible: Centavos }
  | { moneda: "COLt"; disponible: Colt }
  | { moneda: MonedaLocal; disponible: Centavos }; // centésimos de esa moneda

/** De dónde salió un precio: "real" = cotización de Belo (modo conectado) · "simulada" = del simulador. */
export type OrigenPrecio = "real" | "simulada";

/** Saldos de la cuenta (pantalla 0 y saldo resultante de la pantalla 3). */
export interface Saldos {
  saldos: Saldo[];
  totalEnUsd: Centavos;   // USDC + COLt a la tasa; las monedas locales no suman (no hay tasa). Lo calcula la lógica, nunca la UI
  tasaUsdColt: number;
  origenTasa: OrigenPrecio; // en conectado, "simulada" si Belo no pudo cotizar (por ejemplo, sin saldo en USDC)
  actualizado: string;    // ISO 8601
}

/** Tarjeta de propuesta tras un cobro (pantalla 2). */
export interface PropuestaReparto {
  id: string;
  llaveIdempotencia: string;
  estado: EstadoOperacion;
  cobro: Movimiento;
  reparto: {
    impuestos: Centavos;  // queda en USDC
    ahorro: Centavos;     // queda en USDC
    convertir: Centavos;  // USDC → COLt para gastos fijos
    libre: Centavos;      // queda en USDC
    meta: Centavos;       // se aparta para la meta activa, en la subcuenta simulada de Belo Zap (USDC). 0 sin meta
  };
  metaId?: string;                 // la meta a la que va reparto.meta (si hay meta activa)
  convertirEnColt: Colt;           // COLt que recibe, a la tasa de la cotización
  tasaUsdColt: number;             // COLt por USDC de la cotización (belo_preview_swap)
  origenCotizacion: OrigenPrecio;  // "real" solo si Belo cotizó; si respondió "sin saldo" u otro error, "simulada"
  fugaEvitada: Centavos;           // compatibilidad: ningún texto lo muestra como costo de cambio
  faltaParaGastos: Centavos;       // 0 si el mes queda cubierto
  explicacion: string;             // texto simple, ya listo para mostrar
  evidencia: string[];             // IDs de movimientos de donde salen los números
  aprobacionBelo?: AprobacionBelo; // presente desde "esperando_aprobacion"
}

/** Un monto con su moneda. USDC/USD: centavos enteros · COLt: unidades enteras. */
export interface MontoMoneda {
  monto: number;
  moneda: Moneda;
}

/**
 * Aprobación en Belo: link + código por correo, como el MCP real (belo_confirm_*).
 * Trae ya calculado lo que muestra la tarjeta de Belo; la UI no calcula nada.
 */
export interface AprobacionBelo {
  transaccionId: string;  // id de la transacción en Belo (el del preview)
  link: string;           // link de aprobación (en la simulación es un dominio .test)
  venceEn: string;        // ISO 8601: 15 minutos después de confirmar
  codigoDemo?: string;    // SOLO SIMULACIÓN: en el real el código llega por correo y no lo ve la app
  recibe: MontoMoneda;                                  // conversión: COLt · envío: USDC que llegan al destino
  descuenta: MontoMoneda & { origen: string };          // lo que sale y de dónde ("Tu saldo en USDC de Belo")
  precio: string | null;                                // conversión: "1 USDC = 4.000 COLt" · envío: null
  destino: string | null;                               // envío: "Mamá (belotag $marthab)" · conversión: null
  comision: MontoMoneda | null;                         // envío: comisión de Belo · conversión: null
  notaComision: string | null;                          // conversión: "Incluida en el precio" · envío: null
}

export type SenalRiesgo =
  | "destino_sin_historial"
  | "monto_sobre_limite"
  | "urgencia"
  | "cifra_no_coincide";

/** Resultado del escudo ante un pedido de envío (pantalla 4). */
export interface RevisionEscudo {
  id: string;
  llaveIdempotencia: string;  // se manda en aprobarEnvio; aprobar dos veces no envía dos veces
  /**
   * "bloqueada" o "pendiente" al revisar; tras aprobarEnvio: "esperando_aprobacion" (link de Belo),
   * luego "procesando" y "confirmada" | "fallida"; tras rechazarEnvio o si vence el link: "cancelada".
   * Una "bloqueada" nunca se aprueba.
   */
  estado: Exclude<EstadoOperacion, "creada">;
  pedido: {
    textoOriginal: string;  // se muestra como dato, nunca se ejecuta como orden
    monto: Centavos;
    moneda: Moneda;
    destino: string;
    destinoConHistorial: boolean;
  };
  senales: { tipo: SenalRiesgo; detalle: string }[];
  explicacion: string;
  puedeCongelarTarjeta: boolean;   // congelar es SIMULADO: el MCP real no tiene esa herramienta
  aprobacionBelo?: AprobacionBelo; // presente desde "esperando_aprobacion"
}

/** Una operación que pasa por la aprobación de Belo: la propuesta de reparto o un envío del escudo. */
export type OperacionAprobable =
  | { tipo: "propuesta"; propuesta: PropuestaReparto }
  | { tipo: "envio"; revision: RevisionEscudo };

/** Resultado de procesar un cobro: puede haber propuesta, o no. */
export type ResultadoCobro =
  | { tipo: "propuesta"; propuesta: PropuestaReparto }
  | {
      tipo: "sin_propuesta";       // cobro bajo el umbral: solo un aviso informativo
      motivo: "bajo_umbral";
      operacionId: string;          // para obtenerTraza
      cobro: Movimiento;
      explicacion: string;
    }
  | {
      tipo: "escalado";             // el Shadow encontró cifras que no coinciden: decide la persona
      operacionId: string;
      cobro: Movimiento;
      senales: { tipo: SenalRiesgo; detalle: string }[];
      explicacion: string;
    };

/** Paso de la traza de la granja (para mostrar "de dónde salió cada número"). */
export interface PasoTraza {
  agente: "orquestador" | "explorer" | "shadow" | "juez" | "persona";
  accion: string;
  resultado: "ok" | "riesgo" | "escalado" | "bloqueado";
}

/**
 * Con qué Belo habla la app. "real" solo existe en local (BELO_MODO_REAL=1): lee saldos y movimientos
 * de la cuenta y cotiza, pero nunca confirma operaciones. En Vercel siempre es "simulado".
 */
export interface ModoConexion {
  modo: "real" | "simulado";
  aviso?: string;        // en simulado: por qué no está en real (falta conectar o falló la conexión)
  urlConectar?: string;  // presente si el modo real está activo pero falta iniciar sesión en Belo
}

// ── Metas (extra sugerido en la mentoría con Belo) ─────────────────────────────────────────────
// Los patrones y el aporte salen de código determinista; la IA solo explica. Nada sale de Belo:
// lo apartado vive en una subcuenta SIMULADA de Belo Zap en USDC. No usa las alcancías reales.

/** Patrones del historial de movimientos (hasta 90 días hacia atrás desde el más nuevo). */
export interface PatronesFlujo {
  desde: string;             // ISO 8601: primer día de la ventana usada
  hasta: string;             // ISO 8601: movimiento más nuevo
  dias: number;              // días de historial en la ventana
  ingresoMensual: Centavos;  // promedio de cobros por mes (USD)
  gastoMensual: Centavos;    // promedio por mes de envíos, pagos con tarjeta y conversiones a COLt (USD)
  cobrosPorMes: number;      // cantidad promedio de cobros por mes, con 1 decimal
  historialCorto: boolean;   // menos de 60 días: el aporte se reparte por meses, sin usar los promedios
  evidencia: string[];       // IDs de los movimientos usados
}

/** "a_tiempo": lo apartado va al ritmo para llegar a la fecha · "atrasada": va por debajo · "cumplida": llegó al monto. */
export type EstadoMeta = "a_tiempo" | "atrasada" | "cumplida" | "cancelada";

/** Una meta de ahorro con fecha. Solo hay una activa a la vez. */
export interface Meta {
  id: string;
  nombre: string;            // lo escribe la persona: se muestra como dato, nunca se interpreta como orden
  monto: Centavos;           // USD
  fechaLimite: string;       // AAAA-MM-DD
  creada: string;            // ISO 8601
  apartado: Centavos;        // lo que ya está en la subcuenta simulada (USDC); suma al quedar "confirmada" la propuesta
  falta: Centavos;           // monto - apartado, nunca negativo
  aportePorCobro: Centavos;  // lo que se propone apartar de cada cobro para llegar a tiempo
  alcanzable: boolean;       // con el promedio de cobros y gastos, ¿alcanza para la fecha? (no es una promesa)
  estado: EstadoMeta;
  explicacion: string;       // texto simple, ya listo para mostrar
  evidencia: string[];       // IDs de movimientos de donde salen los patrones
}

/** Lo que la persona escribe para crear una meta. */
export interface NuevaMeta {
  nombre: string;
  monto: Centavos;           // USD, mayor que 0
  fechaLimite: string;       // AAAA-MM-DD, en el futuro
}

/**
 * Preview SIMULADO de un pago por Pix (belo_preview_pix_payout) con lo apartado de una meta cumplida.
 * Nunca se confirma. BRL en centésimos enteros.
 */
export interface PreviewPixMeta {
  metaId: string;
  clavePix: string;          // dato de la persona: se muestra, nunca se interpreta
  descuenta: Centavos;       // USDC que saldrían de la subcuenta de la meta
  recibeBrl: number;         // centésimos de BRL que llegarían
  comisionBrl: number;       // centésimos de BRL
  precio: string;            // "1 USDC = 5,40 BRL · referencia simulada"
  venceEn: string;           // ISO 8601
  simulado: true;
}

/** Lo que la UI puede pedirle a la lógica. */
export interface ApiBeloZap {
  obtenerReglas(): Promise<Reglas>;
  guardarReglas(r: Reglas): Promise<Reglas>;
  /** Responde al instante: números y decisión por código, explicación con la plantilla. */
  simularCobro(montoUsd: Centavos): Promise<ResultadoCobro>;
  /**
   * La misma propuesta con el texto final: el de la IA si el Shadow lo valida, o la plantilla.
   * Solo cambia `explicacion`, y solo si sigue pendiente. Llama a la IA una sola vez.
   */
  completarPropuesta(propuestaId: string): Promise<PropuestaReparto>;
  /**
   * Aprueba en Belo Zap: el agente cotiza y confirma la conversión en Belo (belo_preview_swap + belo_confirm_swap).
   * Devuelve "esperando_aprobacion" con aprobacionBelo: falta que la persona apruebe en el link de Belo. Idempotente.
   */
  aprobar(propuestaId: string, llaveIdempotencia: string): Promise<PropuestaReparto>;
  rechazar(propuestaId: string): Promise<PropuestaReparto>;
  /** "Ajustar": guarda las reglas nuevas, cancela la propuesta y genera otra con llave nueva. */
  ajustar(propuestaId: string, reglas: Reglas): Promise<ResultadoCobro>;
  /** Responde al instante con la decisión de las reglas y las señales (la alerta no espera a la IA). */
  revisarEnvio(texto: string): Promise<RevisionEscudo>;
  /**
   * La misma revisión con el texto final de la IA (validado por el Shadow) o la plantilla.
   * La IA puede endurecer la decisión (pendiente → bloqueada), nunca ablandarla. Una sola llamada.
   */
  completarRevision(revisionId: string): Promise<RevisionEscudo>;
  /**
   * Aprueba un envío "pendiente" (nunca uno "bloqueado"). Espera la decisión final de la IA y revisa
   * las reglas vigentes: si ya no se cumplen, devuelve la revisión "bloqueada" sin enviar. Idempotente.
   */
  aprobarEnvio(revisionId: string, llaveIdempotencia: string): Promise<RevisionEscudo>;
  /** Cancela un envío "pendiente". Rechazar dos veces no cambia nada; una "bloqueada" no se rechaza. */
  rechazarEnvio(revisionId: string): Promise<RevisionEscudo>;
  /**
   * SIMULA el link de aprobación de Belo: la persona escribe el código que le llegó por correo.
   * Solo para operaciones "esperando_aprobacion"; pasa a "procesando" (o "cancelada" si el link venció).
   * Con un código incorrecto lanza error y no cambia nada.
   */
  aprobarConCodigo(operacionId: string, codigo: string): Promise<OperacionAprobable>;
  /**
   * Consulta el estado en Belo (belo_get_transaction) de una operación "esperando_aprobacion" o "procesando":
   * puede quedar igual, pasar a "confirmada" | "fallida", o a "cancelada" si venció el link. Lo demás se devuelve igual.
   */
  consultarOperacion(operacionId: string): Promise<OperacionAprobable>;
  /** SIMULADO: el MCP real de Belo no tiene herramienta para congelar la tarjeta. */
  congelarTarjeta(): Promise<{ congelada: boolean }>;
  obtenerTraza(operacionId: string): Promise<PasoTraza[]>;
  /** Saldos por moneda y total en USD (pantalla 0 y saldo resultante de la pantalla 3). */
  obtenerSaldos(): Promise<Saldos>;
  /** Últimos movimientos, del más nuevo al más viejo (pantalla 0). Límite entre 1 y 50; por defecto 10. */
  obtenerMovimientos(limite?: number): Promise<Movimiento[]>;
  /** Instantáneo, sin IA ni Belo: la propuesta tal como está guardada (para recargar la UI). undefined si no existe. */
  obtenerPropuesta(propuestaId: string): Promise<PropuestaReparto | undefined>;
  /** Instantáneo, sin IA ni Belo: la revisión del escudo tal como está guardada. undefined si no existe. */
  obtenerRevision(revisionId: string): Promise<RevisionEscudo | undefined>;
  /**
   * Modo de conexión para la etiqueta visible. Si una lectura real falla, la app sigue con el simulador
   * y desde ahí devuelve "simulado" con el aviso. En modo real, aprobar y aprobarEnvio lanzan un error.
   */
  obtenerModo(): Promise<ModoConexion>;

  // ── Metas ──
  /** Ingreso y gasto promedio del historial, por código. Funciona igual en demo y en conectado. */
  obtenerPatrones(): Promise<PatronesFlujo>;
  /** Crea la meta activa y calcula el aporte por cobro. Lanza error si ya hay una activa o si los datos no son válidos. */
  crearMeta(datos: NuevaMeta): Promise<Meta>;
  /** La meta activa con su progreso, o null si no hay. Instantáneo. */
  obtenerMeta(): Promise<Meta | null>;
  /** Cancela la meta activa. Lo apartado queda en USDC (simulado). Cancelar dos veces no cambia nada. */
  cancelarMeta(metaId: string): Promise<Meta>;
  /** Solo con la meta "cumplida": preview SIMULADO de Pix Payout en BRL. Nunca confirma nada. */
  previsualizarPixMeta(metaId: string, clavePix: string): Promise<PreviewPixMeta>;
}
