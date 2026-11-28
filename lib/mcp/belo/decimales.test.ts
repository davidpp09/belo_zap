import { describe, expect, it } from "vitest";
import { centesimosATexto, precioATasa, textoACentesimos, textoAColt } from "./decimales";

describe("decimales del MCP: textos con muchos decimales, sin float", () => {
  it("textoACentesimos acepta los decimales que mande Belo y redondea al centavo (mitad hacia arriba)", () => {
    expect(textoACentesimos("514.04")).toBe(51404);
    expect(textoACentesimos("20")).toBe(2000);
    expect(textoACentesimos("1.004183")).toBe(100);
    expect(textoACentesimos("1.005")).toBe(101);
    expect(textoACentesimos("0.004999")).toBe(0);
  });

  it("rechaza lo que no es un decimal positivo", () => {
    for (const malo of ["", "-1", "1,5", "abc", "1.2.3"]) expect(() => textoACentesimos(malo)).toThrow();
  });

  it("textoAColt redondea a COLt enteros", () => {
    expect(textoAColt("4800000.00")).toBe(4_800_000);
    expect(textoAColt("4800000.500000")).toBe(4_800_001);
    expect(textoAColt("4799999.499999")).toBe(4_799_999);
  });

  it("precioATasa deja el precio con 2 decimales para la estimación (el monto real sale de baseAmount)", () => {
    expect(precioATasa("19.916675211363169772")).toBe(19.92);
    expect(precioATasa("4000.000000000000000000")).toBe(4000);
    expect(precioATasa("3987.554999999999999999")).toBe(3987.55);
  });

  it("centesimosATexto", () => {
    expect(centesimosATexto(51404)).toBe("514.04");
    expect(centesimosATexto(5)).toBe("0.05");
  });
});
