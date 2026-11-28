import { describe, expect, it } from "vitest";
import { crearProveedorDesdeEntorno } from "./fabrica";

describe("crearProveedorDesdeEntorno: IA_PROVEEDOR elige el adaptador", () => {
  it("por defecto es OpenAI si hay OPENAI_API_KEY", () => {
    expect(crearProveedorDesdeEntorno({ OPENAI_API_KEY: "k" })?.nombre).toBe("openai");
  });

  it("Claude queda como opción extra", () => {
    expect(crearProveedorDesdeEntorno({ IA_PROVEEDOR: "claude", ANTHROPIC_API_KEY: "k" })?.nombre).toBe("claude");
    expect(crearProveedorDesdeEntorno({ ANTHROPIC_API_KEY: "k" })).toBeNull(); // el default es OpenAI
  });

  it("elige Gemini o DeepSeek con su key", () => {
    expect(crearProveedorDesdeEntorno({ IA_PROVEEDOR: "gemini", GEMINI_API_KEY: "k" })?.nombre).toBe("gemini");
    expect(crearProveedorDesdeEntorno({ IA_PROVEEDOR: " DeepSeek ", DEEPSEEK_API_KEY: "k" })?.nombre).toBe("deepseek");
  });

  it("sin la key del proveedor elegido, no hay IA (se usa el respaldo)", () => {
    expect(crearProveedorDesdeEntorno({})).toBeNull();
    expect(crearProveedorDesdeEntorno({ IA_PROVEEDOR: "gemini", OPENAI_API_KEY: "k" })).toBeNull();
    expect(crearProveedorDesdeEntorno({ IA_PROVEEDOR: "deepseek", DEEPSEEK_API_KEY: "  " })).toBeNull();
  });

  it("un proveedor desconocido no hay IA", () => {
    expect(crearProveedorDesdeEntorno({ IA_PROVEEDOR: "otro", OPENAI_API_KEY: "k" })).toBeNull();
  });

  it("IA_MODELO cambia el modelo del adaptador", async () => {
    let cuerpo = "";
    const fetchFalso = (async (_u: string, init: RequestInit) => {
      cuerpo = init.body as string;
      return new Response(JSON.stringify({ choices: [{ message: { content: "Hola." }, finish_reason: "stop" }] }));
    }) as unknown as typeof fetch;
    const p = crearProveedorDesdeEntorno({ IA_PROVEEDOR: "deepseek", DEEPSEEK_API_KEY: "k", IA_MODELO: "deepseek-v4-pro" }, fetchFalso);
    await p?.redactarExplicacion({ tipo: "propuesta", plantilla: "x", hechos: {} });
    expect(JSON.parse(cuerpo).model).toBe("deepseek-v4-pro");
  });
});
