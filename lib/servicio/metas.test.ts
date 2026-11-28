// Metas de punta a punta en el servicio: crear, aparte en el reparto, progreso al confirmar y preview Pix.
import { describe, expect, it } from "vitest";
import type { ResultadoCobro } from "@/lib/contrato";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import { aprobarHastaConfirmar } from "./ayudas-prueba";
import { ServicioBeloZap } from "./servicio";

const HOY = Date.parse("2026-11-28T15:00:00Z");
const crear = (almacen: Almacen = almacenMemoria()) => new ServicioBeloZap({ almacen, dormir: async () => {}, reloj: () => HOY });
const VIAJE = { nombre: "Viaje a Brasil", monto: 80000, fechaLimite: "2027-06-30" };
const propuestaDe = (r: ResultadoCobro) => {
  if (r.tipo !== "propuesta") throw new Error(r.tipo);
  return r.propuesta;
};

describe("Metas en el servicio", () => {
  it("obtenerPatrones sale del historial simulado: 90 días, gasto sin conversiones", async () => {
    expect(await crear().obtenerPatrones()).toMatchObject({ dias: 90, ingresoMensual: 328333, gastoMensual: 61199, cobrosPorMes: 1.7 });
  });

  it("sin meta, obtenerMeta devuelve null y el reparto no cambia", async () => {
    const s = crear();
    expect(await s.obtenerMeta()).toBeNull();
    expect(propuestaDe(await s.simularCobro(300000)).reparto.meta).toBe(0);
  });

  it("crea la meta con su aporte por cobro, a tiempo y alcanzable", async () => {
    const m = await crear().crearMeta(VIAJE);
    expect(m).toMatchObject({ nombre: "Viaje a Brasil", monto: 80000, apartado: 0, falta: 80000, aportePorCobro: 6667, alcanzable: true, estado: "a_tiempo" });
    expect(m.explicacion).toContain("USD 66,67");
    expect(m.evidencia.length).toBeGreaterThan(0);
  });

  it("valida en código: sin nombre, monto 0, fecha pasada o con otra meta activa, lanza", async () => {
    const s = crear();
    await expect(s.crearMeta({ ...VIAJE, nombre: "  " })).rejects.toThrow();
    await expect(s.crearMeta({ ...VIAJE, monto: 0 })).rejects.toThrow();
    await expect(s.crearMeta({ ...VIAJE, fechaLimite: "2026-11-01" })).rejects.toThrow();
    await expect(s.crearMeta({ ...VIAJE, fechaLimite: "30/06/2027" })).rejects.toThrow();
    await s.crearMeta(VIAJE);
    await expect(s.crearMeta(VIAJE)).rejects.toThrow(/activa/);
  });

  it("el cobro aparta para la meta; al quedar confirmada suma una sola vez", async () => {
    const s = crear();
    const meta = await s.crearMeta(VIAJE);
    const p = propuestaDe(await s.simularCobro(300000));
    expect(p.metaId).toBe(meta.id);
    expect(p.reparto.meta).toBeGreaterThan(0);
    expect((await s.obtenerMeta())?.apartado).toBe(0); // pendiente: todavía no se apartó nada

    const confirmada = await aprobarHastaConfirmar(s, p);
    expect(confirmada.estado).toBe("confirmada");
    expect((await s.obtenerMeta())?.apartado).toBe(p.reparto.meta);
    await s.consultarOperacion(p.id); // consultar otra vez no suma de nuevo
    expect((await s.obtenerMeta())?.apartado).toBe(p.reparto.meta);
  });

  it("una propuesta rechazada no aparta nada", async () => {
    const s = crear();
    await s.crearMeta(VIAJE);
    const p = propuestaDe(await s.simularCobro(300000));
    await s.rechazar(p.id);
    expect((await s.obtenerMeta())?.apartado).toBe(0);
  });

  it("al cumplirla: estado cumplida, no pide más aporte y da un preview Pix simulado en BRL", async () => {
    const s = crear();
    const meta = await s.crearMeta({ ...VIAJE, monto: 5000, fechaLimite: "2026-12-05" }); // USD 50 en una semana: todo en un cobro
    await aprobarHastaConfirmar(s, propuestaDe(await s.simularCobro(300000)));
    const cumplida = await s.obtenerMeta();
    expect(cumplida).toMatchObject({ estado: "cumplida", falta: 0, aportePorCobro: 0, apartado: 5000 });
    expect(propuestaDe(await s.simularCobro(300000)).reparto.meta).toBe(0);

    const pix = await s.previsualizarPixMeta(meta.id, "viaje@pix.test");
    expect(pix).toMatchObject({ metaId: meta.id, clavePix: "viaje@pix.test", descuenta: 5000, recibeBrl: 27000, simulado: true });
    expect(pix.precio).toMatch(/referencia simulada/);
  });

  it("sin meta cumplida no hay preview Pix", async () => {
    const s = crear();
    const meta = await s.crearMeta(VIAJE);
    await expect(s.previsualizarPixMeta(meta.id, "viaje@pix.test")).rejects.toThrow(/cumpl/);
  });

  it("cancelar deja la meta fuera del reparto; cancelar dos veces no cambia nada", async () => {
    const s = crear();
    const meta = await s.crearMeta(VIAJE);
    expect((await s.cancelarMeta(meta.id)).estado).toBe("cancelada");
    expect((await s.cancelarMeta(meta.id)).estado).toBe("cancelada");
    expect(await s.obtenerMeta()).toBeNull();
    expect(propuestaDe(await s.simularCobro(300000)).reparto.meta).toBe(0);
    await s.crearMeta(VIAJE); // con la anterior cancelada, se puede crear otra
  });

  it("la meta sobrevive a recargar la página (localStorage)", async () => {
    const almacen = almacenMemoria();
    await crear(almacen).crearMeta(VIAJE);
    expect((await crear(almacen).obtenerMeta())?.nombre).toBe("Viaje a Brasil");
  });
});

describe("Metas: el plan no se achica con cada cobro", () => {
  it("un cobro pendiente no cambia el aporte: los patrones del plan se fijan al crear la meta", async () => {
    const s = crear();
    await s.crearMeta(VIAJE);
    const p = propuestaDe(await s.simularCobro(300000));
    expect(p.reparto.meta).toBe(6667);
    expect((await s.obtenerMeta())?.aportePorCobro).toBe(6667);
  });

  it("después de confirmar un cobro, quedan 11 cobros: el aporte no baja", async () => {
    const s = crear();
    await s.crearMeta(VIAJE);
    await aprobarHastaConfirmar(s, propuestaDe(await s.simularCobro(300000)));
    expect((await s.obtenerMeta())?.aportePorCobro).toBe(6667); // ceil(73.333 / 11)
  });

  it("cobrando y confirmando seguido, se llega a la meta con los 12 cobros del plan, a tiempo", async () => {
    const s = crear();
    await s.crearMeta(VIAJE);
    const aportes: number[] = [];
    for (let i = 0; i < 20; i++) {
      const p = propuestaDe(await s.simularCobro(300000));
      aportes.push(p.reparto.meta);
      expect((await aprobarHastaConfirmar(s, p)).estado).toBe("confirmada");
      if ((await s.obtenerMeta())?.estado === "cumplida") break;
      expect((await s.obtenerMeta())?.estado).toBe("a_tiempo");
    }
    expect(await s.obtenerMeta()).toMatchObject({ estado: "cumplida", apartado: 80000, falta: 0 });
    expect(aportes).toHaveLength(12);
    expect(aportes.every((a) => a === 6666 || a === 6667)).toBe(true); // nunca se achica: 800 / 12, redondeado
    expect(aportes.reduce((s, a) => s + a, 0)).toBe(80000);
  });
});

describe("Metas: la fecha y la zona horaria", () => {
  it("de noche en CDMX (ya es el día siguiente en UTC), \"mañana\" local es válido", async () => {
    // 28 nov 20:00 en CDMX = 29 nov 02:00 UTC: el calendario ofrece desde el 29 nov.
    const s = new ServicioBeloZap({ almacen: almacenMemoria(), dormir: async () => {}, reloj: () => Date.parse("2026-11-29T02:00:00Z") });
    await expect(s.crearMeta({ ...VIAJE, fechaLimite: "2026-11-29" })).resolves.toMatchObject({ estado: "a_tiempo" });
  });

  it("una fecha anterior a hoy (UTC) sigue siendo inválida", async () => {
    const s = new ServicioBeloZap({ almacen: almacenMemoria(), dormir: async () => {}, reloj: () => Date.parse("2026-11-29T02:00:00Z") });
    await expect(s.crearMeta({ ...VIAJE, fechaLimite: "2026-11-28" })).rejects.toThrow(/pasado/);
  });
});

