import { describe, expect, it } from "vitest";
import { destinoTrasLogin } from "./login";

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
