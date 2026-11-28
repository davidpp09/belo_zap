// Datos de data/ con la forma del MCP real: movimientos → transacciones y contactos de belo_list_contacts.
import actividad from "@/data/account.activity.json";
import contactos from "@/data/belo.contacts.json";
import type { Movimiento } from "@/lib/contrato";
import { centesimosATexto } from "./decimales";
import type { ContactoApi, TransaccionBelo } from "./tipos";

export const CONTACTOS = contactos.contacts as ContactoApi[];

/** Nombre de destino que ve la persona y usa el escudo: "Mamá (belotag $marthab)" o "Juan (roomie)". */
export function nombreDestino(c: ContactoApi): string {
  const tag = c.addresses.find((a) => a.addressType === "BELOTAG");
  return tag ? `${c.name} (belotag $${tag.address})` : c.name;
}

export function contactoPorDireccion(address: string): ContactoApi | undefined {
  return CONTACTOS.find((c) => c.addresses.some((a) => a.address === address));
}

function contactoPorNombre(nombre: string): ContactoApi | undefined {
  return CONTACTOS.find((c) => nombreDestino(c) === nombre);
}

/** Un movimiento histórico de data/ expresado como lo devolvería belo_list_transactions. */
export function movimientoATransaccion(m: Movimiento): TransaccionBelo {
  const base = { id: m.id, status: "success" as const, currency: "USDC", amount: centesimosATexto(m.monto), createdAt: m.fecha };
  switch (m.tipo) {
    case "cobro":
      return { ...base, type: "deposit", metadata: { counterparty: m.contraparte, rail: m.canal ?? "" } };
    case "conversion":
      return { ...base, type: "swap", metadata: { pairCode: "USDC/COLt", baseCurrency: "COLt" } };
    case "pago_tarjeta":
      return { ...base, type: "withdrawal", metadata: { channel: "card", merchant: m.contraparte } };
    case "envio": {
      const c = contactoPorNombre(m.contraparte);
      const dir = c?.addresses[0];
      return { ...base, type: "transfer", metadata: { address: dir?.address ?? m.contraparte, addressType: dir?.addressType ?? "ALIAS" } };
    }
  }
}

export const TRANSACCIONES_BASE: TransaccionBelo[] = (actividad.movimientos as Movimiento[]).map(movimientoATransaccion);
