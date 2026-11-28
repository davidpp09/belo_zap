# data/: datos simulados

Todo es ficticio. `lib/mcp/belo/simulado.ts` sirve estos datos con la forma de las herramientas del MCP real de Belo (ver `docs/mcp-real.md`), para poder cambiar al MCP real sin tocar la lógica.

| Archivo | Lo sirve | Contenido |
|---|---|---|
| `account.activity.json` | `belo_list_transactions` | 40 movimientos de Andrea (ago–nov 2026), en centavos USDC. Se sirven como `deposit`, `transfer`, `swap` y `withdrawal`, con montos en texto |
| `account.balances.json` | `belo_get_balances` | Saldos actuales en USDC y COLt; el USDC cuadra con los movimientos |
| `belo.contacts.json` | `belo_list_contacts` | Contactos de Andrea: Mamá y Laura (BELOTAG), Juan (EMAIL) |
| `exchange.fx.json` | `belo_preview_swap` | Precio simulado USDC/COLt (4.000) |
| `card.manage.json` | — (referencia) | Tarjeta de Andrea, activa al empezar. El código no lee este archivo: la tarjeta arranca activa y `simulado_congelar_tarjeta` guarda el cambio. **Simulado:** el MCP real no tiene esa herramienta |
| `reglas.default.json` | — | Reglas por defecto del PRD (sección 4) |
| `escenarios.json` | — | Cobro de la demo (`mov_041`), pedido de estafa y envío legítimo |

Las operaciones siguen el flujo real: `belo_preview_*` → `belo_confirm_*` → `awaiting_approval` (link + código por correo, vence a los 15 min) → `pending` → `success` | `failed`. En la simulación, el código del correo se lee con `simulado_leer_codigo` y se aprueba con `simulado_aprobar_link`; esas dos herramientas no existen en el MCP real.

En noviembre todavía no hay conversiones, así que lo "cubierto" del mes es 0 al llegar el cobro de la demo.
