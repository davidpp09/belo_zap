// Si Belo rechaza la renovación (invalid_grant), el SDK pide invalidar los tokens: la sesión queda sin token,
// /api/belo/estado dice "no conectado" y la UI ofrece "Conectar con Belo" en vez de fallar con 502.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorOAuthBelo } from "./proveedor-oauth";
import { guardarSesion, leerSesion } from "./sesion";

const REDIRECT = "http://localhost:3000/api/belo/callback";
let carpeta: string;

beforeEach(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "belo-zap-prueba-"));
  vi.stubEnv("LOCALAPPDATA", carpeta);
  await guardarSesion({
    cliente: { client_id: "c1", redirect_uris: [REDIRECT] },
    redirectRegistrado: REDIRECT,
    tokens: { access_token: "a", token_type: "Bearer", refresh_token: "r" },
    verificador: "v",
  });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(carpeta, { recursive: true, force: true });
});

describe("ProveedorOAuthBelo.invalidateCredentials", () => {
  it("'tokens' borra solo los tokens: el registro del cliente se conserva", async () => {
    await new ProveedorOAuthBelo(REDIRECT).invalidateCredentials("tokens");
    const s = await leerSesion();
    expect(s.tokens).toBeUndefined();
    expect(s.cliente?.client_id).toBe("c1");
  });

  it("'verifier' borra solo el verificador PKCE", async () => {
    await new ProveedorOAuthBelo(REDIRECT).invalidateCredentials("verifier");
    const s = await leerSesion();
    expect(s.verificador).toBeUndefined();
    expect(s.tokens?.access_token).toBe("a");
  });

  it("'all' borra toda la sesión", async () => {
    await new ProveedorOAuthBelo(REDIRECT).invalidateCredentials("all");
    expect(await leerSesion()).toEqual({});
  });
});
