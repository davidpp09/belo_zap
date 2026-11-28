import { describe, expect, it } from "vitest";
import { almacenMemoria } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

describe("obtenerModo", () => {
  it("sin conexión real, la app está en modo simulado y sin aviso", async () => {
    const servicio = new ServicioBeloZap({ almacen: almacenMemoria() });
    expect(await servicio.obtenerModo()).toEqual({ modo: "simulado" });
  });
});
