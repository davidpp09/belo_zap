# data/: datos simulados

Todo es ficticio. Imita las herramientas del MCP V1 de Belo para poder cambiar al MCP real sin tocar la lógica.

| Archivo | Imita | Contenido |
|---|---|---|
| `account.activity.json` | `account.activity` | 40 movimientos de Andrea (ago–nov 2026), montos en centavos USDC |
| `account.balances.json` | `account.balances` | Saldos actuales; el USDC cuadra con los movimientos |
| `exchange.fx.json` | `exchange.fx` | Tasa USDC/COLt simulada (4.000) |
| `card.manage.json` | `card.manage` | Estado de la tarjeta |
| `reglas.default.json` | — | Reglas por defecto del PRD (sección 4) |
| `escenarios.json` | — | Cobro de la demo (`mov_041`), pedido de estafa y envío legítimo |

`ramp.fiat_crypto` y `transaction.approve` son acciones: no tienen datos, las simula el adaptador.
En noviembre todavía no hay conversiones, así que lo "cubierto" del mes es 0 al llegar el cobro de la demo.
