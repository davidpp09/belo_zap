const formato = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2026-11-26T18:00:00Z" → "26 nov". */
export function fechaCorta(iso: string): string {
  return formato
    .formatToParts(new Date(iso))
    .filter((parte) => parte.type === "day" || parte.type === "month")
    .map((parte) => parte.value.replace(".", ""))
    .join(" ");
}
