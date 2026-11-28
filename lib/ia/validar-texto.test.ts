import { describe, expect, it } from "vitest";
import { extraerNumeros, validarTextoIa } from "./validar-texto";

describe("extraerNumeros: formato es-CO, en centésimos", () => {
  it("lee miles con punto y decimales con coma", () => {
    expect(extraerNumeros("USD 3.000 y USD 2.000,03 y COLt 4.800.000.")).toEqual([300000, 200003, 480000000]);
  });

  it("ignora números pegados a IDs, cuentas o belotags", () => {
    expect(extraerNumeros("ver mov_041, la cuenta ****8812 y $marta2")).toEqual([]);
  });

  it("lee porcentajes y números sueltos", () => {
    expect(extraerNumeros("el 25 % y 1,5 %, rompe 2 reglas")).toEqual([2500, 150, 200]);
  });

  it("marca como ilegible (NaN) lo que no está en formato es-CO", () => {
    expect(extraerNumeros("USD 3,000")).toEqual([Number.NaN]);
    expect(extraerNumeros("1.5 %")).toEqual([Number.NaN]);
  });
});

describe("validarTextoIa: el Shadow revisa el texto de la IA", () => {
  const permitidos = [300000, 75000, 45000, 120000, 60000, 2700, 480000000, 2500, 1500];

  it("acepta un texto que solo usa números calculados", () => {
    const texto = "Te llegaron USD 3.000: USD 750 a impuestos (25 %) y USD 450 de ahorro. " +
      "Convertimos USD 1.200 (COLt 4.800.000) y quedan USD 600.";
    expect(validarTextoIa(texto, permitidos)).toEqual({ ok: true });
  });

  it("rechaza un número inventado y dice cuál", () => {
    const r = validarTextoIa("Convertimos USD 1.300 a COLt.", permitidos);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toContain("1.300");
  });

  it("rechaza números que no puede verificar (formato inglés, fechas)", () => {
    expect(validarTextoIa("You received USD 3,000.", permitidos).ok).toBe(false);
    expect(validarTextoIa("Llegó el 29/11.", permitidos).ok).toBe(false);
  });

  it("rechaza promesas de rendimiento o predicciones del mercado", () => {
    expect(validarTextoIa("Con esto vas a ganar un buen rendimiento.", permitidos).ok).toBe(false);
    expect(validarTextoIa("El dólar va a subir, te conviene esperar.", permitidos).ok).toBe(false);
  });

  it("rechaza hablar del cambio como costo: de más, pérdida o ahorro en el cambio", () => {
    expect(validarTextoIa("Si convirtieras todo pagarías USD 27 de más.", permitidos).ok).toBe(false);
    expect(validarTextoIa("Convertir todo sería una pérdida para ti.", permitidos).ok).toBe(false);
    expect(validarTextoIa("Te ahorras USD 27 en el cambio.", permitidos).ok).toBe(false);
    expect(validarTextoIa("Con esta conversión ahorras dinero, tu reparto queda listo.", permitidos).ok).toBe(false);
  });

  it("pero acepta el ahorro como apartado del reparto", () => {
    expect(validarTextoIa("Recibiste USD 3.000: USD 450 van a tu ahorro, en USDC.", permitidos)).toEqual({ ok: true });
  });

  it("rechaza que diga que ya movió plata", () => {
    expect(validarTextoIa("Ya convertí USD 1.200 por vos.", permitidos).ok).toBe(false);
  });

  it("exige segunda persona: rechaza el texto en tercera persona que devolvió la IA real", () => {
    const real = "La propuesta distribuye el cobro de USD 3.000: USD 750 para impuestos y USD 450 para ahorro. " +
      "También propone convertir USD 1.200 a COLt y dejar USD 600 libres.";
    const r = validarTextoIa(real, permitidos);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toMatch(/segunda persona/);
  });

  it("rechaza hablar de la persona o el usuario en tercera persona", () => {
    expect(validarTextoIa("El usuario recibió USD 3.000.", permitidos).ok).toBe(false);
    expect(validarTextoIa("Su cobro de USD 3.000 ya llegó; recibiste todo.", permitidos).ok).toBe(false);
  });

  it("acepta el tono del PRD: 'Recibiste…', 'te propongo…'", () => {
    const prd = "Recibiste USD 3.000. Según tus reglas, USD 750 quedan para impuestos y USD 450 de ahorro. " +
      "Te propongo convertir solo USD 1.200 a COLt; USD 600 quedan libres en USDC.";
    expect(validarTextoIa(prd, permitidos)).toEqual({ ok: true });
  });

  it("acepta un texto del escudo en segunda persona", () => {
    expect(validarTextoIa("Frené este envío: rompe 2 de tus reglas y no se movió nada.", [200])).toEqual({ ok: true });
  });

  it("rechaza textos vacíos o demasiado largos", () => {
    expect(validarTextoIa("   ", permitidos).ok).toBe(false);
    expect(validarTextoIa("a".repeat(801), permitidos).ok).toBe(false);
  });
});
