// Modo real o simulado. En real se leen saldos, movimientos y precio de la cuenta de Belo;
// si algo falla, la app sigue con el simulador y lo avisa. Nunca se confirma nada en real.
import type { ModoConexion } from "@/lib/contrato";
import { AdaptadorBelo } from "@/lib/mcp/adaptador";
import { type ConexionBeloReal, MENSAJE_SIN_OPERAR } from "@/lib/mcp/belo/remoto";

export const AVISO_FALLO = "No pudimos conectar con Belo. Seguimos con datos simulados.";
export const AVISO_SIN_SESION = "Falta conectar tu cuenta de Belo.";

export class GestorModo {
  private readonly lector?: AdaptadorBelo;
  private estado?: Promise<ModoConexion>;
  private fallo = false;

  constructor(private readonly conexion?: ConexionBeloReal) {
    this.lector = conexion ? new AdaptadorBelo(conexion.cliente) : undefined;
  }

  async obtenerModo(): Promise<ModoConexion> {
    if (this.fallo) return { modo: "simulado", aviso: AVISO_FALLO };
    this.estado ??= this.consultar();
    return this.estado;
  }

  async esReal(): Promise<boolean> {
    return (await this.obtenerModo()).modo === "real";
  }

  async asegurarQueSePuedeOperar(): Promise<void> {
    if (await this.esReal()) throw new Error(MENSAJE_SIN_OPERAR);
  }

  /** Lee de la cuenta real si está en modo real; si falla, marca el fallo y usa el respaldo simulado. */
  async leer<T>(real: (lector: AdaptadorBelo) => Promise<T>, simulado: () => Promise<T>): Promise<T> {
    if (!this.lector || !(await this.esReal())) return simulado();
    try {
      return await real(this.lector);
    } catch {
      this.fallo = true;
      return simulado();
    }
  }

  private async consultar(): Promise<ModoConexion> {
    const estado = await this.conexion?.estado();
    if (!estado?.activo) return { modo: "simulado" };
    if (!estado.conectado) {
      return { modo: "simulado", aviso: AVISO_SIN_SESION, urlConectar: this.conexion!.urlConectar };
    }
    return { modo: "real" };
  }
}
