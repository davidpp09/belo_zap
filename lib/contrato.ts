// Contrato compartido entre la lógica (rama mcp-logica) y la UI (rama ui-ux).
// Si algo aquí cambia, se acuerda entre los dos y se cambia primero en main.
// Montos en USD/USDC: CENTAVOS enteros (USD 1.200,00 = 120000). En COLt: unidades enteras.
// Imita el MCP real de Belo (docs/mcp-real.md): la conversión es USDC → COLt.

export type Centavos = number;
export type Moneda = "USD" | "USDC" | "COLt";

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
  | { moneda: "COLt"; disponible: Colt };

/** Saldos de la cuenta (pantalla 0 y saldo resultante de la pantalla 3). */
export interface Saldos {
  saldos: Saldo[];
  totalEnUsd: Centavos;   // USDC + COLt a la tasa simulada; lo calcula la lógica, nunca la UI
  tasaUsdColt: number;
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
  };
  convertirEnColt: Colt;           // COLt que recibe, a la tasa de la cotización
  tasaUsdColt: number;             // COLt por USDC de la cotización (belo_preview_swap)
  fugaEvitada: Centavos;           // lo que costaría convertir todo hoy
  faltaParaGastos: Centavos;       // 0 si el mes queda cubierto
  explicacion: string;             // texto simple, ya listo para mostrar
  evidencia: string[];             // IDs de movimientos de donde salen los números
  aprobacionBelo?: AprobacionBelo; // presente desde "esperando_aprobacion"
}

/** Aprobación en Belo: link + código por correo. Así funciona el MCP real (belo_confirm_*). */
export interface AprobacionBelo {
  transaccionId: string;  // id de la transacción en Belo (el del preview)
  link: string;           // link de aprobación (en la simulación es un dominio .test)
  venceEn: string;        // ISO 8601: 15 minutos después de confirmar
  codigoDemo?: string;    // SOLO SIMULACIÓN: en el real el código llega por correo y no lo ve la app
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
  congelarTarjeta(): Promise<{ congelada: boolean }>;
  obtenerTraza(operacionId: string): Promise<PasoTraza[]>;
  /** Saldos por moneda y total en USD (pantalla 0 y saldo resultante de la pantalla 3). */
  obtenerSaldos(): Promise<Saldos>;
  /** Últimos movimientos, del más nuevo al más viejo (pantalla 0). Límite entre 1 y 50; por defecto 10. */
  obtenerMovimientos(limite?: number): Promise<Movimiento[]>;
}
