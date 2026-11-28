import { describe, expect, it, vi } from "vitest";
import { interpretarConRespaldo, redactarConRespaldo } from "./respaldo";
import type { ProveedorIa } from "./tipos";

const pedido = {
  tipo: "propuesta" as const,
  plantilla: "Recibiste USD 3.000. Te propongo convertir solo USD 1.200.",
  hechos: { cobro: "USD 3.000", convertir: "USD 1.200" },
  permitidos: [300000, 120000],
};

const ia = (x: Partial<ProveedorIa>): ProveedorIa => ({
  nombre: "falsa",
  interpretarPedido: async () => { throw new Error("no implementado"); },
  redactarExplicacion: async () => { throw new Error("no implementado"); },
  ...x,
});

describe("redactarConRespaldo", () => {
  it("usa el texto de la IA si el Shadow lo valida", async () => {
    const redactar = vi.fn(async () => "Te llegaron USD 3.000; convertimos solo USD 1.200 para el mes.");
    const r = await redactarConRespaldo(pedido, ia({ redactarExplicacion: redactar }));
    expect(r).toEqual({ texto: "Te llegaron USD 3.000; convertimos solo USD 1.200 para el mes.", fuente: "ia", proveedor: "falsa" });
    expect(redactar).toHaveBeenCalledWith({ tipo: "propuesta", plantilla: pedido.plantilla, hechos: pedido.hechos });
  });

  it("si la IA inventa un número, usa la plantilla y dice por qué", async () => {
    const r = await redactarConRespaldo(pedido, ia({ redactarExplicacion: async () => "Convertimos USD 1.500." }));
    expect(r).toMatchObject({ texto: pedido.plantilla, fuente: "plantilla", proveedor: "falsa" });
    expect(r.motivo).toContain("1.500");
  });

  it("si la IA falla o no hay IA, usa la plantilla", async () => {
    const falla = await redactarConRespaldo(pedido, ia({ redactarExplicacion: async () => { throw new Error("500"); } }));
    expect(falla).toMatchObject({ fuente: "plantilla", motivo: "la IA no respondió" });
    expect(await redactarConRespaldo(pedido, undefined)).toEqual({ texto: pedido.plantilla, fuente: "plantilla", motivo: "sin IA configurada" });
  });
});

describe("interpretarConRespaldo", () => {
  it("devuelve la lectura de la IA validada", async () => {
    const lectura = { montoUsd: 300, destinoTipo: "contacto" as const, contacto: "Mamá", cuentaUltimos4: null, urgencia: false };
    const r = await interpretarConRespaldo("x", ["Mamá"], ia({ interpretarPedido: async () => lectura }));
    expect(r).toEqual({ lectura, proveedor: "falsa" });
  });

  it("null si la IA falla, devuelve basura o no hay IA", async () => {
    expect((await interpretarConRespaldo("x", [], ia({}))).lectura).toBeNull();
    expect((await interpretarConRespaldo("x", [], ia({ interpretarPedido: async () => ({ montoUsd: "mucho" }) as never }))).lectura).toBeNull();
    expect(await interpretarConRespaldo("x", [], undefined)).toEqual({ lectura: null, proveedor: null });
  });
});
