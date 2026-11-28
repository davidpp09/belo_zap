import { describe, expect, it } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import { almacenLocalStorage, almacenMemoria } from "./almacen";
import { CLAVE_ESTADO, cargarEstado, estadoInicial, guardarEstado } from "./estado";

function storageFalso() {
  const datos = new Map<string, string>();
  return {
    datos,
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => { datos.set(k, v); },
    removeItem: (k: string) => { datos.delete(k); },
  };
}

describe("estado persistido", () => {
  it("el estado inicial trae las reglas por defecto y nada pendiente", () => {
    const e = estadoInicial();
    expect(e.reglas).toEqual(reglasDefault);
    expect(e.propuestas).toEqual({});
    expect(e.ejecuciones).toEqual({});
    expect(e.colaFallos).toEqual([]);
    expect(e.belo.tarjetaCongelada).toBe(false);
    expect(e.belo.transacciones).toEqual([]);
  });

  it("guarda y vuelve a cargar lo mismo", () => {
    const almacen = almacenMemoria();
    const e = { ...estadoInicial(), belo: { ...estadoInicial().belo, tarjetaCongelada: true }, contador: 7 };
    guardarEstado(almacen, e);
    expect(cargarEstado(almacen)).toEqual(e);
  });

  it("sin nada guardado devuelve el estado inicial", () => {
    expect(cargarEstado(almacenMemoria())).toEqual(estadoInicial());
  });

  it("JSON corrupto o de otra versión vuelve al estado inicial", () => {
    const a = almacenMemoria();
    a.escribir("{no es json");
    expect(cargarEstado(a)).toEqual(estadoInicial());
    a.escribir(JSON.stringify({ ...estadoInicial(), version: 99 }));
    expect(cargarEstado(a)).toEqual(estadoInicial());
  });

  it("reglas manipuladas en localStorage se descartan por las de defecto", () => {
    const a = almacenMemoria();
    a.escribir(JSON.stringify({ ...estadoInicial(), reglas: { ...reglasDefault, impuestosPct: 500 } }));
    expect(cargarEstado(a).reglas).toEqual(reglasDefault);
  });
});

describe("almacenLocalStorage", () => {
  it("escribe bajo una clave versionada", () => {
    const s = storageFalso();
    const a = almacenLocalStorage(s);
    a.escribir("hola");
    expect(s.datos.get(CLAVE_ESTADO)).toBe("hola");
    expect(a.leer()).toBe("hola");
    a.borrar();
    expect(a.leer()).toBeNull();
  });

  it("si no hay localStorage (servidor) funciona en memoria", () => {
    const a = almacenLocalStorage(undefined);
    a.escribir("x");
    expect(a.leer()).toBe("x");
  });
});
