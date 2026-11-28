// SOLO SERVIDOR. La sesión OAuth con Belo vive fuera del proyecto, en %LOCALAPPDATA%\belo-zap
// (el proyecto puede estar en una carpeta sincronizada como OneDrive): nunca en el navegador,
// en localStorage, en commits, en la nube ni en logs.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import type { OAuthClientInformationMixed, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";

export interface SesionBelo {
  cliente?: OAuthClientInformationMixed;
  redirectRegistrado?: string;
  /** Los permisos con que se registró el cliente: si el login pide otros, se registra de nuevo. */
  scopesRegistrados?: string;
  tokens?: OAuthTokens;
  verificador?: string;
  estadoOAuth?: string;
  /** El último state ya canjeado: si el navegador repite la vuelta, se reconoce sin canjear otra vez. */
  estadoUsado?: string;
}

/** %LOCALAPPDATA%/belo-zap/sesion.json en Windows; ~/.local/share/belo-zap/sesion.json en Mac o Linux. */
export function rutaSesion(env: Record<string, string | undefined> = process.env, inicio: string = homedir()): string {
  const base = env.LOCALAPPDATA || path.join(inicio, ".local", "share");
  return path.join(base, "belo-zap", "sesion.json");
}

export async function leerSesion(): Promise<SesionBelo> {
  try {
    return JSON.parse(await readFile(rutaSesion(), "utf8")) as SesionBelo;
  } catch {
    return {};
  }
}

export async function guardarSesion(cambios: Partial<SesionBelo>): Promise<void> {
  const ruta = rutaSesion();
  const actual = await leerSesion();
  await mkdir(path.dirname(ruta), { recursive: true });
  await writeFile(ruta, JSON.stringify({ ...actual, ...cambios }), { encoding: "utf8", mode: 0o600 });
}

export async function borrarSesion(): Promise<void> {
  await rm(rutaSesion(), { force: true });
}
