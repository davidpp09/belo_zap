// SOLO SERVIDOR. Proveedor OAuth para el SDK de MCP: registro dinámico, PKCE y refresh con bifrost.belo.app.
import { randomBytes } from "node:crypto";
import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import type { OAuthClientInformationMixed, OAuthClientMetadata, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import { SCOPES_BELO } from "./permisos";
import { borrarSesion, guardarSesion, leerSesion } from "./sesion";

export class ProveedorOAuthBelo implements OAuthClientProvider {
  private urlAutorizacion?: URL;

  constructor(private readonly redirect: string) {}

  get redirectUrl(): string {
    return this.redirect;
  }

  get clientMetadata(): OAuthClientMetadata {
    return {
      client_name: "Belo Zap (local)",
      redirect_uris: [this.redirect],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: SCOPES_BELO,
    };
  }

  /** La URL de Belo a la que hay que mandar a la persona para que inicie sesión. */
  get pendiente(): URL | undefined {
    return this.urlAutorizacion;
  }

  async state(): Promise<string> {
    const estadoOAuth = randomBytes(16).toString("hex");
    await guardarSesion({ estadoOAuth });
    return estadoOAuth;
  }

  // Si cambió el puerto local o los permisos, el registro anterior no sirve: se registra de nuevo.
  async clientInformation(): Promise<OAuthClientInformationMixed | undefined> {
    const sesion = await leerSesion();
    const vigente = sesion.redirectRegistrado === this.redirect && sesion.scopesRegistrados === SCOPES_BELO;
    return vigente ? sesion.cliente : undefined;
  }

  async saveClientInformation(cliente: OAuthClientInformationMixed): Promise<void> {
    await guardarSesion({ cliente, redirectRegistrado: this.redirect, scopesRegistrados: SCOPES_BELO });
  }

  async tokens(): Promise<OAuthTokens | undefined> {
    return (await leerSesion()).tokens;
  }

  async saveTokens(tokens: OAuthTokens): Promise<void> {
    await guardarSesion({ tokens });
  }

  redirectToAuthorization(url: URL): void {
    this.urlAutorizacion = url;
  }

  async saveCodeVerifier(verificador: string): Promise<void> {
    await guardarSesion({ verificador });
  }

  /**
   * El SDK la llama si Belo rechaza la renovación (invalid_grant) o el cliente. Sin token, /api/belo/estado
   * dice "no conectado" y la UI ofrece volver a conectar, en vez de fallar en cada lectura.
   */
  async invalidateCredentials(alcance: "all" | "client" | "tokens" | "verifier" | "discovery"): Promise<void> {
    if (alcance === "all") return borrarSesion();
    if (alcance === "tokens") return guardarSesion({ tokens: undefined });
    if (alcance === "verifier") return guardarSesion({ verificador: undefined });
    if (alcance === "client") return guardarSesion({ cliente: undefined, redirectRegistrado: undefined, scopesRegistrados: undefined });
  }

  async codeVerifier(): Promise<string> {
    const { verificador } = await leerSesion();
    if (!verificador) throw new Error("No hay un inicio de sesión con Belo en curso");
    return verificador;
  }
}
