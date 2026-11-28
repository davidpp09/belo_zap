import { afterEach, describe, expect, it, vi } from "vitest";
import { bloquearSiNoEsLocal } from "./modo";

const local = new Request("http://localhost:3000/api/belo/estado");
const desplegado = new Request("https://belo-zap.vercel.app/api/belo/estado");

function post(origin: string | null, tipo = "application/json") {
  const headers: Record<string, string> = { "Content-Type": tipo };
  if (origin) headers.Origin = origin;
  return new Request("http://127.0.0.1:3000/api/belo/herramienta", { method: "POST", headers, body: "{}" });
}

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

describe("Origin: otra página no puede usar la sesión", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("rechaza un Origin que no es local (otra página web)", () => {
    vi.stubEnv("BELO_MODO_REAL", "1");
    expect(bloquearSiNoEsLocal(post("https://pagina-mala.com"))?.status).toBe(403);
    expect(bloquearSiNoEsLocal(post("http://localhost.pagina-mala.com"))?.status).toBe(403);
    expect(bloquearSiNoEsLocal(post("null"))?.status).toBe(403);
  });

  it("deja pasar el Origin de la propia app local", () => {
    vi.stubEnv("BELO_MODO_REAL", "1");
    expect(bloquearSiNoEsLocal(post("http://127.0.0.1:3000"))).toBeNull();
    expect(bloquearSiNoEsLocal(post("http://localhost:3000"))).toBeNull();
  });

  it("sin Origin (navegación al login o al callback) deja pasar un GET local", () => {
    vi.stubEnv("BELO_MODO_REAL", "1");
    expect(bloquearSiNoEsLocal(new Request("http://127.0.0.1:3000/api/belo/login"))).toBeNull();
  });

  it("un POST tiene que ser JSON y traer Origin local (un form o text/plain no pasan)", () => {
    vi.stubEnv("BELO_MODO_REAL", "1");
    expect(bloquearSiNoEsLocal(post("http://127.0.0.1:3000", "text/plain"))?.status).toBe(403);
    expect(bloquearSiNoEsLocal(post(null))?.status).toBe(403);
  });
});
