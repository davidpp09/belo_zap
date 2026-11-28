import { describe, expect, it } from "vitest";
import { accionCallback, destinoTrasLogin } from "./login";

const belo = new URL("https://bifrost.belo.app/authorize?x=1");

describe("a dónde va la persona después de pedir el login", () => {
  it("si ya estaba autorizada, vuelve a la app como conectada", () => {
    expect(destinoTrasLogin("AUTHORIZED", undefined)).toBe("conectado");
  });

  it("si hace falta iniciar sesión, va a Belo", () => {
    expect(destinoTrasLogin("REDIRECT", belo)).toBe(belo);
  });

  it("si pidió redirigir pero no hay URL de Belo, es un error (nunca dice conectado)", () => {
    expect(destinoTrasLogin("REDIRECT", undefined)).toBe("error");
  });
});

describe("qué hacer cuando Belo devuelve a la persona al callback", () => {
  const conTokens = { tokens: { access_token: "x", token_type: "Bearer" } };

  it("con un state en curso y código, canjea el código", () => {
    expect(accionCallback({ codigo: "c", state: "s1" }, { estadoOAuth: "s1" })).toBe("canjear");
  });

  it("si el navegador repite la vuelta con el state ya usado y hay tokens, dice conectado", () => {
    expect(accionCallback({ codigo: "c", state: "s1" }, { ...conTokens, estadoUsado: "s1" })).toBe("conectado");
  });

  it("un state ya usado sin tokens es un error", () => {
    expect(accionCallback({ codigo: "c", state: "s1" }, { estadoUsado: "s1" })).toBe("error");
  });

  it("un state desconocido es un error aunque haya tokens (CSRF)", () => {
    expect(accionCallback({ codigo: "c", state: "otro" }, { ...conTokens, estadoUsado: "s1" })).toBe("error");
  });

  it("sin state o sin código es un error", () => {
    expect(accionCallback({ codigo: null, state: "s1" }, { estadoOAuth: "s1" })).toBe("error");
    expect(accionCallback({ codigo: "c", state: null }, { ...conTokens, estadoUsado: "s1" })).toBe("error");
  });
});
