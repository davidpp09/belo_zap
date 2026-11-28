import { describe, expect, it, vi } from "vitest";
import { RegistroIdempotente } from "./idempotencia";

describe("RegistroIdempotente (caso 7)", () => {
  it("ejecuta una sola vez por llave y devuelve el mismo resultado", async () => {
    const registro = new RegistroIdempotente<string>();
    const fn = vi.fn(async () => "op_confirmada");
    const a = await registro.ejecutarUnaVez("idem_1", fn);
    const b = await registro.ejecutarUnaVez("idem_1", fn);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(a).toEqual({ valor: "op_confirmada", repetido: false });
    expect(b).toEqual({ valor: "op_confirmada", repetido: true });
  });

  it("dos aprobaciones simultáneas con la misma llave ejecutan una vez", async () => {
    const registro = new RegistroIdempotente<number>();
    let llamadas = 0;
    const fn = async () => {
      llamadas += 1;
      await new Promise((r) => setTimeout(r, 5));
      return 42;
    };
    const [a, b] = await Promise.all([registro.ejecutarUnaVez("k", fn), registro.ejecutarUnaVez("k", fn)]);
    expect(llamadas).toBe(1);
    expect(a.valor).toBe(42);
    expect(b.valor).toBe(42);
  });

  it("llaves distintas ejecutan por separado", async () => {
    const registro = new RegistroIdempotente<string>();
    const fn = vi.fn(async () => "x");
    await registro.ejecutarUnaVez("a", fn);
    await registro.ejecutarUnaVez("b", fn);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("si la ejecución lanza, no guarda nada y se puede reintentar", async () => {
    const registro = new RegistroIdempotente<string>();
    await expect(registro.ejecutarUnaVez("k", async () => { throw new Error("boom"); })).rejects.toThrow("boom");
    expect(registro.obtener("k")).toBeUndefined();
    const r = await registro.ejecutarUnaVez("k", async () => "ok");
    expect(r.valor).toBe("ok");
  });

  it("se reconstruye desde lo persistido", async () => {
    const registro = new RegistroIdempotente<string>({ idem_1: "guardado" });
    const fn = vi.fn(async () => "nuevo");
    const r = await registro.ejecutarUnaVez("idem_1", fn);
    expect(fn).not.toHaveBeenCalled();
    expect(r).toEqual({ valor: "guardado", repetido: true });
    expect(registro.exportar()).toEqual({ idem_1: "guardado" });
  });
});
