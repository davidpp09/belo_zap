import path from "node:path";
import { describe, expect, it } from "vitest";
import { rutaSesion } from "./sesion";

describe("dónde vive la sesión de Belo", () => {
  it("en Windows, en %LOCALAPPDATA%/belo-zap (fuera del proyecto y de OneDrive)", () => {
    const ruta = rutaSesion({ LOCALAPPDATA: "C:/Users/x/AppData/Local" }, "C:/Users/x");
    expect(ruta).toBe(path.join("C:/Users/x/AppData/Local", "belo-zap", "sesion.json"));
  });

  it("sin LOCALAPPDATA (Mac o Linux), en ~/.local/share/belo-zap", () => {
    expect(rutaSesion({}, "/home/x")).toBe(path.join("/home/x", ".local", "share", "belo-zap", "sesion.json"));
  });

  it("nunca dentro de la carpeta del proyecto", () => {
    const ruta = rutaSesion(process.env, "/home/x");
    expect(ruta.startsWith(process.cwd())).toBe(false);
  });
});
