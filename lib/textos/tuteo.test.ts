// Todos los textos van en tuteo neutro ("abre", "confirma", "¿lo apruebas?"). Este test falla si aparece voseo
// en la lógica (plantillas, prompts, errores), los mocks, los datos de la demo o el brief de UI.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(__dirname, "..", "..");

const VOSEO = [
  "abrí", "abrila", "confirmá", "confirmalo", "cambiá", "tenés", "querés", "podés", "sos", "revisá", "revisalo",
  "tocá", "pedilo", "usá", "devolvé", "respondé", "reescribí", "hablale", "mostrá", "mostralo", "llamá", "dejá",
  "volvé", "mirá", "escribí", "elegí", "fijate", "andá", "poné", "hacé", "avisá", "aprobá", "aprobalo", "rechazá",
  "ajustá", "enviá", "mandá", "mandale", "sacá", "sacalos", "convertí", "seguí", "decime", "contame",
];
const PATRON = new RegExp(`(?<!\\p{L})(${VOSEO.join("|")})(?!\\p{L})`, "giu");

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return /\.ts$/.test(n) && !/\.test\.ts$/.test(n) ? [ruta] : [];
  });
}

const revisados = [
  ...archivos(join(RAIZ, "lib")),
  ...readdirSync(join(RAIZ, "mocks")).map((n) => join(RAIZ, "mocks", n)),
  join(RAIZ, "data", "escenarios.json"),
  join(RAIZ, "docs", "ui-brief.md"),
];

describe("tuteo neutro", () => {
  it("el detector encuentra voseo y no confunde tuteo", () => {
    expect("Abrí el link y confirmá".match(PATRON)).toEqual(["Abrí", "confirmá"]);
    expect("Abre el link, confirma y cambia. ¿Lo apruebas? Lo pedí en Belo.".match(PATRON)).toBeNull();
  });

  it.each(revisados.map((r) => [r.slice(RAIZ.length + 1), r]))("%s no tiene voseo", (_nombre, ruta) => {
    const lineas = readFileSync(ruta as string, "utf8").split(/\r?\n/);
    const hallazgos = lineas.flatMap((l, i) => (l.match(PATRON) ?? []).map((m) => `línea ${i + 1}: ${m}`));
    expect(hallazgos).toEqual([]);
  });
});
