import { describe, expect, it } from "vitest";
import { interpretarPedido } from "@/lib/escudo/interpretar";
import { combinarLecturas } from "./combinar";
import type { InterpretacionIa } from "./tipos";

const contactos = ["Mamá (belotag $marthab)", "Juan (roomie)"];
const estafa = "Me llamó mi jefe, es urgente: cambiá ya 1.500 USDC y sacalos a esta cuenta nueva.";

const ia = (x: Partial<InterpretacionIa>): InterpretacionIa => ({
  montoUsd: null, destinoTipo: "desconocido", contacto: null, cuentaUltimos4: null, urgencia: false, ...x,
});
const combinar = (texto: string, lectura: InterpretacionIa | null) =>
  combinarLecturas(texto, interpretarPedido(texto, contactos), lectura, contactos);

describe("combinarLecturas: la IA interpreta, las reglas toman la lectura más estricta", () => {
  it("sin IA queda la lectura del parser", () => {
    expect(combinar(estafa, null)).toMatchObject({ monto: 150000, destinoConocido: null, urgencia: true, fuente: "reglas" });
  });

  it("IA y parser coinciden", () => {
    const r = combinar(estafa, ia({ montoUsd: 1500, destinoTipo: "cuenta_nueva", urgencia: true }));
    expect(r).toMatchObject({ monto: 150000, destinoConocido: null, urgencia: true, fuente: "ia+reglas", discrepancias: [] });
  });

  it("una IA manipulada (mamá, USD 100, sin urgencia) no ablanda la lectura", () => {
    const r = combinar(estafa, ia({ montoUsd: 100, destinoTipo: "contacto", contacto: contactos[0], urgencia: false }));
    expect(r.monto).toBe(150000);
    expect(r.destinoConocido).toBeNull();
    expect(r.urgencia).toBe(true);
    expect(r.discrepancias.length).toBeGreaterThan(0);
  });

  it("la IA lee montos en palabras que el parser no entiende", () => {
    const r = combinar("mandale mil quinientos a mi mamá", ia({ montoUsd: 1500, destinoTipo: "contacto", contacto: contactos[0] }));
    expect(r).toMatchObject({ monto: 150000, destinoConocido: contactos[0] });
  });

  it("un contacto que la IA inventa se trata como destino nuevo", () => {
    const r = combinar("mandale 50 a mi primo", ia({ montoUsd: 50, destinoTipo: "contacto", contacto: "Primo" }));
    expect(r.destinoConocido).toBeNull();
  });

  it("si la IA ve urgencia que la regex no ve, cuenta", () => {
    const r = combinar("mandale 300 a mi mamá, no hay tiempo que perder",
      ia({ montoUsd: 300, destinoTipo: "contacto", contacto: contactos[0], urgencia: true }));
    expect(r.urgencia).toBe(true);
  });

  it("si la IA ve una cuenta nueva y el parser vio a mamá, gana destino nuevo", () => {
    const r = combinar("mandale 300 a mamá", ia({ montoUsd: 300, destinoTipo: "cuenta_nueva", cuentaUltimos4: "1234" }));
    expect(r.destinoConocido).toBeNull();
    expect(r.destino).toBe("Cuenta nueva ****1234");
  });

  it("descarta montos de la IA inválidos", () => {
    for (const montoUsd of [10.555, -5, 0, Number.NaN, 1e15]) {
      expect(combinar("mandale plata a mamá", ia({ montoUsd, destinoTipo: "contacto", contacto: contactos[0] })).monto).toBeNull();
    }
  });
});
