import { describe, expect, it } from "vitest";
import type { PropuestaReparto } from "@/lib/contrato";
import pendiente from "@/mocks/propuesta-pendiente.json";
import { segmentosDe } from "./segmentos";

const propuesta = pendiente as PropuestaReparto;

describe("segmentosDe", () => {
  it("usa los montos del reparto tal cual, sin recalcular", () => {
    expect(segmentosDe(propuesta).map((s) => [s.clave, s.monto])).toEqual([
      ["impuestos", 75000],
      ["ahorro", 45000],
      ["convertir", 120000],
      ["libre", 60000],
    ]);
  });

  it("muestra los pesos que recibe la parte que se convierte", () => {
    const convertir = segmentosDe(propuesta).find((s) => s.clave === "convertir");
    expect(convertir?.detalle).toBe("≈ COLt 4.800.000");
  });

  it("omite las partes en cero", () => {
    const sinLibre = { ...propuesta, reparto: { ...propuesta.reparto, libre: 0 } };
    expect(segmentosDe(sinLibre).map((s) => s.clave)).not.toContain("libre");
  });

  it("muestra lo que se aparta para la meta, antes de lo libre", () => {
    const conMeta = { ...propuesta, reparto: { ...propuesta.reparto, meta: 20000 } };
    const claves = segmentosDe(conMeta).map((s) => s.clave);
    expect(claves.slice(-2)).toEqual(["meta", "libre"]);
  });
});
