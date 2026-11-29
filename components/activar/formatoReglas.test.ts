import { describe, expect, it } from "vitest";
import { leerMontoUsd } from "@/components/meta/formato";
import { formatearPorcentaje, leerPorcentaje, montoEditable } from "./formatoReglas";

describe("leerPorcentaje", () => {
  it.each([
    ["25", 25],
    ["12,5", 12.5],
    ["12.5", 12.5],
    ["0", 0],
    ["100", 100],
    ["15 %", 15],
  ])("lee %s como %d", (texto, valor) => {
    expect(leerPorcentaje(texto)).toBe(valor);
  });

  it.each(["", "abc", "-5", "101", "12,345"])("rechaza %s", (texto) => {
    expect(leerPorcentaje(texto)).toBeNull();
  });
});

describe("montoEditable", () => {
  it("se puede volver a leer sin perder centavos", () => {
    for (const centavos of [120000, 40000, 50000, 51404]) {
      expect(leerMontoUsd(montoEditable(centavos))).toBe(centavos);
    }
  });
});

describe("formatearPorcentaje", () => {
  it("usa coma decimal y el signo con espacio", () => {
    expect(formatearPorcentaje(25)).toBe("25 %");
    expect(formatearPorcentaje(12.5)).toBe("12,5 %");
  });
});
