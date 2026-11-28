import { describe, expect, it } from "vitest";
import actividad from "@/data/account.activity.json";
import type { Movimiento } from "@/lib/contrato";
import { contactosConHistorial, explorarCobro, explorarDestino } from "./explorer";
import { juzgarCobro, juzgarEnvio } from "./juez";
import { verificarCobro } from "./shadow";

const base = actividad.movimientos as Movimiento[];
const cobroNov: Movimiento = {
  id: "mov_041", fecha: "2026-11-28T14:05:00Z", tipo: "cobro", monto: 300000,
  moneda: "USDC", contraparte: "Cliente Studio NY", canal: "deel",
};
const fuente = [...base, cobroNov];

describe("Explorer", () => {
  it("encuentra el cobro y calcula lo cubierto del mes (0 en noviembre)", () => {
    const h = explorarCobro("mov_041", fuente);
    expect(h.cobro.monto).toBe(300000);
    expect(h.cubiertoMes).toBe(0);
    expect(h.evidencia).toContain("mov_041");
  });

  it("suma las conversiones del mismo mes como evidencia", () => {
    const h = explorarCobro("mov_026", fuente); // cobro del 28 oct; conversión mov_027 el 29 oct
    expect(h.cubiertoMes).toBe(275000);
    expect(h.evidencia).toEqual(["mov_026", "mov_027"]);
  });

  it("lanza si el cobro no existe o no es un cobro", () => {
    expect(() => explorarCobro("mov_999", fuente)).toThrow();
    expect(() => explorarCobro("mov_002", fuente)).toThrow();
  });

  it("con contactos reales: conocido = está en belo_list_contacts Y tiene envíos en el historial", () => {
    const agenda = [
      { id: "ct_001", nombre: "Mamá", destino: "Mamá (belotag $marthab)", direccion: { tipo: "BELOTAG" as const, valor: "marthab" } },
      { id: "ct_009", nombre: "Pedro", destino: "Pedro (belotag $pedrito)", direccion: { tipo: "BELOTAG" as const, valor: "pedrito" } },
    ];
    // Pedro está en contactos pero nunca recibió plata; Juan recibió pero no está en la agenda: ninguno cuenta.
    expect(contactosConHistorial(fuente, agenda)).toEqual(["Mamá (belotag $marthab)"]);
  });

  it("sabe qué destinos tienen historial, con evidencia", () => {
    expect(contactosConHistorial(fuente)).toContain("Mamá (belotag $marthab)");
    const mama = explorarDestino("Mamá (belotag $marthab)", fuente);
    expect(mama.destinoConHistorial).toBe(true);
    expect(mama.evidencia.length).toBeGreaterThan(0);
    expect(explorarDestino("Cuenta nueva ****8812", fuente).destinoConHistorial).toBe(false);
  });
});

describe("Shadow", () => {
  it("confirma cuando las cifras coinciden con la fuente", () => {
    expect(verificarCobro(explorarCobro("mov_041", fuente), fuente).ok).toBe(true);
  });

  it("caso 10: el Explorer dice 3.100 pero la fuente dice 3.000 → discrepancia", () => {
    const h = explorarCobro("mov_041", fuente);
    const v = verificarCobro({ ...h, cobro: { ...h.cobro, monto: 310000 } }, fuente);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.senales[0].tipo).toBe("cifra_no_coincide");
  });

  it("marca discrepancia si lo cubierto no coincide o la evidencia no existe", () => {
    const h = explorarCobro("mov_041", fuente);
    expect(verificarCobro({ ...h, cubiertoMes: 50000 }, fuente).ok).toBe(false);
    expect(verificarCobro({ ...h, evidencia: ["mov_041", "mov_inventado"] }, fuente).ok).toBe(false);
  });
});

describe("Juez", () => {
  const reparto = { aplica: true as const, impuestos: 1, ahorro: 1, convertir: 1, meta: 0, libre: 1, noConvertido: 3, fugaEvitada: 0, faltaParaGastos: 0 };

  it("propone si todo coincide y aplica el reparto", () => {
    expect(juzgarCobro({ ok: true }, reparto).decision).toBe("proponer");
  });

  it("solo informa bajo el umbral", () => {
    expect(juzgarCobro({ ok: true }, { aplica: false, motivo: "bajo_umbral" })).toEqual({ decision: "informar", motivo: "bajo_umbral" });
  });

  it("escala ante una discrepancia, aunque el reparto aplique", () => {
    const d = juzgarCobro({ ok: false, senales: [{ tipo: "cifra_no_coincide", detalle: "x" }] }, reparto);
    expect(d.decision).toBe("escalar");
  });

  it("bloquea un envío con reglas violadas o monto ilegible; si no, propone", () => {
    expect(juzgarEnvio({ senales: [], reglasVioladas: ["monto_destino_nuevo"] }, true).decision).toBe("bloquear");
    expect(juzgarEnvio({ senales: [], reglasVioladas: [] }, false).decision).toBe("bloquear");
    expect(juzgarEnvio({ senales: [], reglasVioladas: [] }, true).decision).toBe("proponer");
  });
});
