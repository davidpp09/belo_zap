// SOLO SERVIDOR. Proveedor OAuth para el SDK de MCP: registro dinámico, PKCE y refresh con bifrost.belo.app.
import { randomBytes } from "node:crypto";
import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import type { OAuthClientInformationMixed, OAuthClientMetadata, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import { guardarSesion, leerSesion } from "./sesion";

// Solo lectura: sin swaps:execute ni transfers:initiate, el token no puede mover dinero aunque el código fallara.
export const SCOPES_BELO = "account:read transactions:read offline_access";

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

  // Si cambió el puerto local, el registro anterior tiene otro redirect: se registra de nuevo.
  async clientInformation(): Promise<OAuthClientInformationMixed | undefined> {
    const sesion = await leerSesion();
    return sesion.redirectRegistrado === this.redirect ? sesion.cliente : undefined;
  }

  async saveClientInformation(cliente: OAuthClientInformationMixed): Promise<void> {
    await guardarSesion({ cliente, redirectRegistrado: this.redirect });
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

  async codeVerifier(): Promise<string> {
    const { verificador } = await leerSesion();
    if (!verificador) throw new Error("No hay un inicio de sesión con Belo en curso");
    return verificador;
  }
}
