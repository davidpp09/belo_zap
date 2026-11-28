import { describe, expect, it, vi } from "vitest";
import { ErrorConexion, ESPERAS_MS, ejecutarConReintentos } from "./reintentos";

const sinEspera = () => {
  const esperas: number[] = [];
  return { esperas, dormir: async (ms: number) => { esperas.push(ms); } };
};

describe("ejecutarConReintentos", () => {
  it("las esperas son 1, 2, 4 y 8 segundos", () => {
    expect(ESPERAS_MS).toEqual([1000, 2000, 4000, 8000]);
  });

  it("confirma al primer intento sin esperar", async () => {
    const { esperas, dormir } = sinEspera();
    const r = await ejecutarConReintentos(async () => "ok", { dormir });
    expect(r).toEqual({ estado: "confirmada", valor: "ok", intentos: 1 });
    expect(esperas).toEqual([]);
  });

  it("reintenta errores de conexión con backoff y confirma", async () => {
    const { esperas, dormir } = sinEspera();
    let n = 0;
    const r = await ejecutarConReintentos(async () => {
      n += 1;
      if (n < 3) throw new ErrorConexion("timeout");
      return "ok";
    }, { dormir });
    expect(r).toMatchObject({ estado: "confirmada", intentos: 3 });
    expect(esperas).toEqual([1000, 2000]);
  });

  it("tras agotar el tope, una caída de conexión queda desconocida (no fallida)", async () => {
    const { esperas, dormir } = sinEspera();
    const fn = vi.fn(async () => { throw new ErrorConexion("sin red"); });
    const r = await ejecutarConReintentos(fn, { dormir });
    expect(r.estado).toBe("desconocida");
    expect(r.intentos).toBe(5);
    expect(fn).toHaveBeenCalledTimes(5);
    expect(esperas).toEqual([1000, 2000, 4000, 8000]);
  });

  it("un rechazo de negocio queda fallida sin reintentar", async () => {
    const { esperas, dormir } = sinEspera();
    const fn = vi.fn(async () => { throw new Error("saldo insuficiente"); });
    const r = await ejecutarConReintentos(fn, { dormir });
    expect(r).toMatchObject({ estado: "fallida", intentos: 1, error: "saldo insuficiente" });
    expect(esperas).toEqual([]);
  });
});
