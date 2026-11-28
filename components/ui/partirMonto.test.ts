import { describe, expect, it } from "vitest";
import { formatearColt, formatearUsd } from "@/lib/dinero/formato";
import { partirMonto } from "./partirMonto";

describe("partirMonto", () => {
  it("separa moneda, enteros y decimales", () => {
    expect(partirMonto(formatearUsd(200003))).toEqual({
      moneda: "USD",
      entero: "2.000",
      decimales: "03",
    });
  });

  it("no inventa decimales cuando el monto es redondo", () => {
    expect(partirMonto(formatearUsd(300000))).toEqual({
      moneda: "USD",
      entero: "3.000",
      decimales: undefined,
    });
  });

  it("funciona con COLt", () => {
    expect(partirMonto(formatearColt(4800000))).toEqual({
      moneda: "COLt",
      entero: "4.800.000",
      decimales: undefined,
    });
  });
});
