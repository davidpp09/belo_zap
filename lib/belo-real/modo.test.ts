import { afterEach, describe, expect, it, vi } from "vitest";
import { bloquearSiNoEsLocal } from "./modo";

const local = new Request("http://localhost:3000/api/belo/estado");
const desplegado = new Request("https://belo-zap.vercel.app/api/belo/estado");

describe("candado del modo real", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sin BELO_MODO_REAL responde 404, aunque sea local", () => {
    vi.stubEnv("BELO_MODO_REAL", "");
    expect(bloquearSiNoEsLocal(local)?.status).toBe(404);
  });

  it("con BELO_MODO_REAL=1 y petición local deja pasar", () => {
    vi.stubEnv("BELO_MODO_REAL", "1");
    expect(bloquearSiNoEsLocal(local)).toBeNull();
    expect(bloquearSiNoEsLocal(new Request("http://127.0.0.1:3000/api/belo/estado"))).toBeNull();
  });

  it("con BELO_MODO_REAL=1 pero fuera de localhost responde 404", () => {
    vi.stubEnv("BELO_MODO_REAL", "1");
    expect(bloquearSiNoEsLocal(desplegado)?.status).toBe(404);
  });

  it("solo acepta exactamente 1", () => {
    vi.stubEnv("BELO_MODO_REAL", "true");
    expect(bloquearSiNoEsLocal(local)?.status).toBe(404);
  });
});
