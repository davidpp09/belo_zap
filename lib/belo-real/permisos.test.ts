import { describe, expect, it } from "vitest";
import { SCOPES_BELO, tokenSinPermisos } from "./permisos";

describe("permisos que pide el login a Belo", () => {
  const pedidos = SCOPES_BELO.split(" ");

  it("pide lectura, swaps:execute (para cotizar) y offline_access", () => {
    expect([...pedidos].sort()).toEqual(["account:read", "offline_access", "swaps:execute", "transactions:read"]);
  });

  it.each(["transfers:initiate", "payments:write", "pix:write", "vaults:write", "cards:write", "end-users:write"])(
    "nunca pide %s",
    (permiso) => {
      expect(pedidos).not.toContain(permiso);
    },
  );

  it("un token de solo lectura (el login anterior) obliga a volver a entrar", () => {
    expect(tokenSinPermisos("account:read transactions:read")).toBe(true);
  });

  it("un token con todos los permisos sirve aunque Belo no devuelva offline_access", () => {
    expect(tokenSinPermisos("account:read transactions:read swaps:execute")).toBe(false);
  });

  it("sin scope en el token, hay que volver a entrar", () => {
    expect(tokenSinPermisos(undefined)).toBe(true);
  });
});
