// SOLO SERVIDOR. La sesión OAuth con Belo vive en un archivo local ignorado por git:
// nunca en el navegador, en localStorage, en commits ni en logs.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { OAuthClientInformationMixed, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";

export interface SesionBelo {
  cliente?: OAuthClientInformationMixed;
  redirectRegistrado?: string;
  tokens?: OAuthTokens;
  verificador?: string;
  estadoOAuth?: string;
}

const RUTA = path.join(process.cwd(), ".belo", "sesion.json");

export async function leerSesion(): Promise<SesionBelo> {
  try {
    return JSON.parse(await readFile(RUTA, "utf8")) as SesionBelo;
  } catch {
    return {};
  }
}

export async function guardarSesion(cambios: Partial<SesionBelo>): Promise<void> {
  const actual = await leerSesion();
  await mkdir(path.dirname(RUTA), { recursive: true });
  await writeFile(RUTA, JSON.stringify({ ...actual, ...cambios }), { encoding: "utf8", mode: 0o600 });
}

export async function borrarSesion(): Promise<void> {
  await rm(RUTA, { force: true });
}
