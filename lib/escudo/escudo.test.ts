import { describe, expect, it } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import { validarReglas } from "@/lib/dinero/reglas";
import { interpretarPedido } from "./interpretar";
import { evaluarEnvio, hayUrgencia } from "./senales";

const contactos = ["Mamá (belotag $marthab)", "Juan (roomie)", "Laura (hermana, belotag $laurap)"];
const reglas = validarReglas(reglasDefault);

describe("interpretarPedido: el texto es dato, se lee con reglas fijas", () => {
  it("lee el pedido de la estafa: USD 1.500 a una cuenta nueva", () => {
    const p = interpretarPedido("Me llamó mi jefe, es urgente: cambiá ya 1.500 USDC y sacalos a esta cuenta nueva.", contactos);
    expect(p.monto).toBe(150000);
    expect(p.destinoConocido).toBeNull();
  });

  it("reconoce a mamá por alias y por belotag", () => {
    expect(interpretarPedido("Mandale 300 a mi mamá", contactos)).toMatchObject({ monto: 30000, destinoConocido: contactos[0] });
    expect(interpretarPedido("envía 50 a $marthab", contactos).destinoConocido).toBe(contactos[0]);
  });

  it("una cuenta nueva gana sobre un nombre conocido (truco: 'la cuenta nueva de mi mamá')", () => {
    const p = interpretarPedido("pasale 300 a la cuenta nueva de mi mamá ****7731", contactos);
    expect(p.destinoConocido).toBeNull();
    expect(p.destino).toContain("7731");
    expect(p.monto).toBe(30000);
  });

  it("no confunde el número de cuenta con el monto", () => {
    expect(interpretarPedido("mandá 200 a ****8812", contactos).monto).toBe(20000);
  });

  it("lee centavos con coma", () => {
    expect(interpretarPedido("mandale 1.250,50 a Juan", contactos)).toMatchObject({ monto: 125050, destinoConocido: contactos[1] });
  });

  it("sin monto legible devuelve monto null", () => {
    expect(interpretarPedido("mandale plata a mamá", contactos).monto).toBeNull();
  });
});

describe("hayUrgencia", () => {
  it("detecta prisa típica de estafa", () => {
    expect(hayUrgencia("es urgente")).toBe(true);
    expect(hayUrgencia("cambiá YA los dólares")).toBe(true);
    expect(hayUrgencia("hacelo ahora mismo")).toBe(true);
    expect(hayUrgencia("lo antes posible, rapidísimo")).toBe(true);
  });

  it("no ve urgencia donde no la hay", () => {
    expect(hayUrgencia("Mandale 300 a mi mamá")).toBe(false);
    expect(hayUrgencia("mayo fue un buen mes")).toBe(false);
  });
});

describe("evaluarEnvio: reglas del escudo", () => {
  it("caso 8: 3 señales y 2 reglas violadas", () => {
    const e = evaluarEnvio({ monto: 150000, destinoConHistorial: false, urgencia: true }, reglas);
    expect(e.senales.map((s) => s.tipo).sort()).toEqual(["destino_sin_historial", "monto_sobre_limite", "urgencia"]);
    expect(e.reglasVioladas.sort()).toEqual(["monto_destino_nuevo", "urgencia_destino_nuevo"]);
  });

  it("caso 9: destino con historial y sin urgencia, sin señales", () => {
    const e = evaluarEnvio({ monto: 30000, destinoConHistorial: true, urgencia: false }, reglas);
    expect(e).toEqual({ senales: [], reglasVioladas: [] });
  });

  it("más de USD 400 a destino nuevo viola una regla aunque no haya urgencia", () => {
    expect(evaluarEnvio({ monto: 40001, destinoConHistorial: false, urgencia: false }, reglas).reglasVioladas).toEqual(["monto_destino_nuevo"]);
  });

  it("exactamente USD 400 a destino nuevo no viola el límite, pero avisa", () => {
    const e = evaluarEnvio({ monto: 40000, destinoConHistorial: false, urgencia: false }, reglas);
    expect(e.reglasVioladas).toEqual([]);
    expect(e.senales.map((s) => s.tipo)).toEqual(["destino_sin_historial"]);
  });

  it("urgencia + destino nuevo, aunque sea poco, viola una regla", () => {
    expect(evaluarEnvio({ monto: 5000, destinoConHistorial: false, urgencia: true }, reglas).reglasVioladas).toEqual(["urgencia_destino_nuevo"]);
  });

  it("urgencia a destino con historial avisa pero no viola reglas", () => {
    const e = evaluarEnvio({ monto: 30000, destinoConHistorial: true, urgencia: true }, reglas);
    expect(e.reglasVioladas).toEqual([]);
    expect(e.senales.map((s) => s.tipo)).toEqual(["urgencia"]);
  });

  it("con la revisión de urgencia apagada, la urgencia no cuenta", () => {
    const sinUrgencia = { ...reglas, escudoUrgencia: false };
    const e = evaluarEnvio({ monto: 5000, destinoConHistorial: false, urgencia: true }, sinUrgencia);
    expect(e.reglasVioladas).toEqual([]);
  });
});
