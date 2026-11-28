import { describe, expect, it } from "vitest";
import { anchoDeAvance, formatearBrl, formatearDecimal, formatearFecha, leerMontoUsd } from "./formato";

describe("formatearFecha", () => {
  it("muestra el día, el mes corto y el año", () => {
    expect(formatearFecha("2027-06-30")).toBe("30 jun 2027");
  });

  it("ignora la hora de un ISO completo", () => {
    expect(formatearFecha("2026-01-05T23:30:00.000Z")).toBe("5 ene 2026");
  });
});

describe("formatearBrl y formatearDecimal", () => {
  it("formatea centésimos de BRL", () => {
    expect(formatearBrl(432000)).toBe("BRL 4.320");
    expect(formatearBrl(432050)).toBe("BRL 4.320,50");
  });

  it("usa coma decimal", () => {
    expect(formatearDecimal(1.5)).toBe("1,5");
    expect(formatearDecimal(2)).toBe("2");
  });
});

describe("leerMontoUsd", () => {
  it.each([
    ["800", 80000],
    ["800,5", 80050],
    ["66,67", 6667],
    ["66.67", 6667],
    ["1.000", 100000],
    ["1.000,50", 100050],
    ["USD 800", 80000],
    [" 2 500 ", 250000],
  ])("lee %s como %i centavos", (texto, centavos) => {
    expect(leerMontoUsd(texto)).toBe(centavos);
  });

  it.each(["", "0", "abc", "-5", "8,9999", "1e3"])("rechaza %s", (texto) => {
    expect(leerMontoUsd(texto)).toBeNull();
  });
});

describe("anchoDeAvance", () => {
  it("es proporcional y no pasa de 100", () => {
    expect(anchoDeAvance(20000, 80000)).toBe(25);
    expect(anchoDeAvance(90000, 80000)).toBe(100);
    expect(anchoDeAvance(0, 0)).toBe(0);
  });
});
