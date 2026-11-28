import { describe, expect, it } from "vitest";
import { asegurarHerramientaPermitida, HERRAMIENTAS_PERMITIDAS } from "./herramientas";

describe("lista cerrada de herramientas del MCP real", () => {
  it("solo permite lecturas y cotizaciones", () => {
    expect([...HERRAMIENTAS_PERMITIDAS].sort()).toEqual([
      "belo_get_balances",
      "belo_list_transactions",
      "belo_preview_swap",
      "belo_preview_transfer",
    ]);
  });

  it.each([...HERRAMIENTAS_PERMITIDAS])("deja pasar %s", (nombre) => {
    expect(asegurarHerramientaPermitida(nombre)).toBe(nombre);
  });

  it.each([
    "belo_confirm_swap",
    "belo_confirm_transfer",
    "belo_confirm_pix_payout",
    "belo_accept_pix_payout_terms",
    "belo_get_transaction",
    "belo_list_contacts",
    "simulado_aprobar_link",
    "BELO_GET_BALANCES",
    "belo_get_balances ",
    "",
  ])("rechaza %j", (nombre) => {
    expect(() => asegurarHerramientaPermitida(nombre)).toThrow(/no está permitida/);
  });

  it("rechaza valores que no son texto", () => {
    expect(() => asegurarHerramientaPermitida(undefined)).toThrow(/no está permitida/);
    expect(() => asegurarHerramientaPermitida({ toString: () => "belo_get_balances" })).toThrow(/no está permitida/);
  });
});
