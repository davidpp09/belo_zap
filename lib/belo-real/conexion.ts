// SOLO SERVIDOR. Cliente MCP hacia Belo, con la lista cerrada de herramientas antes de cada llamada.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { asegurarHerramientaPermitida } from "./herramientas";
import { URL_MCP_BELO } from "./modo";
import { limpiarRespuesta } from "./privacidad";
import { ProveedorOAuthBelo } from "./proveedor-oauth";

/** La herramienta respondió con error (por ejemplo "…\ncode: insufficient_funds"): el texto lo traduce el adaptador. */
export class ErrorHerramientaBelo extends Error {}

let conexion: Promise<Client> | null = null;

async function conectar(redirect: string): Promise<Client> {
  const cliente = new Client({ name: "belo-zap-local", version: "0.1.0" });
  const transporte = new StreamableHTTPClientTransport(new URL(URL_MCP_BELO), {
    authProvider: new ProveedorOAuthBelo(redirect),
  });
  await cliente.connect(transporte);
  return cliente;
}

function obtenerCliente(redirect: string): Promise<Client> {
  conexion ??= conectar(redirect).catch((error: unknown) => {
    conexion = null;
    throw error;
  });
  return conexion;
}

/** Tras iniciar sesión de nuevo, la próxima llamada abre otra conexión con el token nuevo. */
export function reiniciarConexion(): void {
  conexion = null;
}

interface ResultadoHerramienta {
  isError?: boolean;
  structuredContent?: unknown;
  content?: { type: string; text?: string }[];
}

function leerResultado(resultado: ResultadoHerramienta): unknown {
  const texto = resultado.content?.find((parte) => parte.type === "text")?.text ?? "";
  if (resultado.isError) throw new ErrorHerramientaBelo(texto);
  return resultado.structuredContent ?? JSON.parse(texto);
}

export async function llamarHerramienta(nombre: unknown, argumentos: unknown, redirect: string): Promise<unknown> {
  const herramienta = asegurarHerramientaPermitida(nombre);
  const args = argumentos && typeof argumentos === "object" ? (argumentos as Record<string, unknown>) : {};
  const cliente = await obtenerCliente(redirect);
  const resultado = (await cliente.callTool({ name: herramienta, arguments: args })) as ResultadoHerramienta;
  return limpiarRespuesta(herramienta, leerResultado(resultado));
}
