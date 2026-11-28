// Contrato de Metas en main: la UI ya puede construir sus pantallas. La lógica llega por mcp-logica.
import { describe, expect, it } from "vitest";
import { almacenMemoria } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

const crear = () => new ServicioBeloZap({ almacen: almacenMemoria() });

describe("Metas: contrato publicado (todavía sin lógica)", () => {
  it("sin meta creada, obtenerMeta devuelve null", async () => {
    expect(await crear().obtenerMeta()).toBeNull();
  });

  it("los demás métodos avisan que Metas está en construcción", async () => {
    const s = crear();
    await expect(s.obtenerPatrones()).rejects.toThrow(/Metas/);
    await expect(s.crearMeta({ nombre: "Viaje a Brasil", monto: 80000, fechaLimite: "2027-06-30" })).rejects.toThrow(/Metas/);
    await expect(s.cancelarMeta("meta_001")).rejects.toThrow(/Metas/);
    await expect(s.previsualizarPixMeta("meta_001", "clave@pix.test")).rejects.toThrow(/Metas/);
  });

  it("sin meta, el reparto de una propuesta trae meta en 0 y sin metaId", async () => {
    const r = await crear().simularCobro(300000);
    if (r.tipo !== "propuesta") throw new Error("se esperaba propuesta");
    expect(r.propuesta.reparto.meta).toBe(0);
    expect(r.propuesta.metaId).toBeUndefined();
  });
});
