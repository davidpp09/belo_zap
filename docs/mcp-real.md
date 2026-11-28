# MCP real de Belo: herramientas y mapa con nuestro simulado

Fuente: guía "belo para agentes: cómo conectar el MCP (hackathon 27/11)" y el listado de herramientas obtenido conectando el MCP real con permisos de consulta (28 nov 2026). No se hizo ninguna operación.

## Conexión
- **URL:** `https://b2b.belo.app/mcp`, transporte HTTP.
- **Autenticación:** OAuth por usuario, con registro dinámico del cliente (sin client ID ni secreto).
- **Permisos:** "Consultar" (lectura) y "Operar" (Pix, convertir y transferir), elegidos por la persona al conectar.
- **Claude Code:** `claude mcp add --transport http belo https://b2b.belo.app/mcp`, luego `/mcp` → `belo` → autenticar.
- **Opera con dinero real. No hay sandbox.** Usar montos chicos.

## Cómo se aprueba (flujo real)
1. El agente pide una cotización (`belo_preview_*`), que devuelve `id` y `expiresAt`.
2. El agente confirma (`belo_confirm_*` con `transactionId` = el `id` del preview). La transacción queda en `awaiting_approval` con un **link de aprobación de Belo**.
3. La persona abre el link: ve destino, monto y comisión, y confirma con un **código que le llega por correo**.
4. Estado: `awaiting_approval` → `pending` → `success` | `failed` (se consulta con `belo_get_transaction`).
5. El link vence a los **15 minutos** y la cotización se actualiza sola.

## Herramientas (18)
### Lectura
| Herramienta | Parámetros | Devuelve |
|---|---|---|
| `belo_get_balances` | — | Saldo por moneda (decimales como texto), `yield.rate`, `earned` (`total`, `today`, `month`) |
| `belo_list_vaults` | `currencyCode` | Alcancías: `details` (nombre y meta), `balance`, `rate`, `isYieldActive` |
| `belo_get_vault` | `vaultId`* | Una alcancía con lo ganado por periodo |
| `belo_list_contacts` | `search`, `addressType` | Hasta 30 contactos (propias, favoritos, recientes) con direcciones y su `addressType` |
| `belo_get_contact` | `contactId`* | Un contacto con todas sus direcciones |
| `belo_get_deposit_addresses` | `currency` | Direcciones para fondear |
| `belo_get_transfer_networks` | `currency`* | Redes con `minAmount`, `maxAmount`, `fee` y `available` (BELOTAG siempre) |
| `belo_list_transactions` | `currency`, `type` (deposit, withdrawal, swap, transfer, pix_payout), `from`, `to`, `page`, `limit` | Historial del más reciente al más antiguo, con `metadata`, `receipt` y `pagination` |
| `belo_get_transaction` | `transactionId`* | Estado (`awaiting_approval`, `pending`, `success`, `failed`) y `approval` |
| `belo_get_pix_payout_price` | `brlAmount` | Precio informativo del retiro pix |
| `belo_find_pix_recipient` | `address`* | Titular de una clave pix |

### Cotizaciones (no mueven dinero)
| Herramienta | Parámetros | Devuelve |
|---|---|---|
| `belo_preview_swap` | `pairCode`* (ej. `USDT/ARGt`), `type`* (BUY o SELL), `quoteCurrency`*, `quoteAmount`* | `id`, `price`, montos y `expiresAt` |
| `belo_preview_transfer` | `address`*, `addressType`* (on-chain, CVU, CBU, ALIAS, QR, BELOTAG, EMAIL, USER, DEPAY_QR), `currency`*, `quoteAmount`*, `quoteCurrency` | `id`, `amount` que recibe el destino, `fee`, `exchangeRate`, `expiresAt` y `debits` |
| `belo_preview_pix_payout` | `address`*, `amount`* (BRL) | `id`, `brlAmount`, `recipientName`, `fee`, `exchangeRate`, `expiresAt` y `debits` |

### Ejecución (mueven dinero, piden aprobación; irreversibles)
| Herramienta | Parámetros |
|---|---|
| `belo_confirm_swap` | `transactionId`*, `waitForApproval` |
| `belo_confirm_transfer` | `transactionId`*, `waitForApproval` |
| `belo_confirm_pix_payout` | `transactionId`*, `waitForApproval` |
| `belo_accept_pix_payout_terms` | `acceptedTerms`* (`true`), `requestId`, `waitForApproval` |

### Monedas disponibles
BTC, ETH, USDT, USDC, SOL y las stablecoins locales de Twin Finance: BRAt, ARGt, MEXt, CHLt, **COLt (peso colombiano)**, BOLt y PERt.

## Mapa con nuestro adaptador simulado
Desde el 28 nov, `lib/mcp/belo/simulado.ts` imita estas herramientas con sus nombres, formas (montos en texto) y flujo de aprobación. `lib/mcp/adaptador.ts` las traduce al dominio. Para usar el MCP real hay que reemplazar solo la simulación por un cliente real con la misma interfaz (`ClienteBelo`).

| Belo Zap (adaptador) | MCP real | Estado en la simulación |
|---|---|---|
| `saldos()` | `belo_get_balances` | Imitado. Se ignoran `yield` y `earned` (CNV) |
| `movimientos()` | `belo_list_transactions` (paginado) | Imitado |
| `contactos()` | `belo_list_contacts` | Imitado |
| `tasaUsdColt()`, `pedirConversion()` | `belo_preview_swap` (`USDC/COLt`, SELL) | Imitado |
| `pedirEnvio()` | `belo_preview_transfer` (BELOTAG o EMAIL) | Imitado |
| `confirmar()` | `belo_confirm_swap` / `belo_confirm_transfer` → `awaiting_approval` | Imitado, con vencimiento de 15 min |
| `consultar()` | `belo_get_transaction` → `pending` / `success` / `failed` | Imitado |
| `aprobarConCodigoSimulado()` | Link de aprobación de Belo + código por correo | **Simulado** (`simulado_aprobar_link`, `simulado_leer_codigo`) |
| Historial de destinos del escudo | `belo_list_contacts` + `belo_list_transactions` (type transfer) | Imitado: conocido = contacto con envíos previos |
| `congelarTarjetaSimulado()` | **No existe en el MCP actual** | **Simulado** (`simulado_congelar_tarjeta`) |
| Apartar impuestos y ahorro | **Alcancías: solo lectura** (`belo_list_vaults`, `belo_get_vault`). No hay herramienta para crear ni mover a alcancías | **Simulado:** quedan en USDC y la traza lo dice |

Campos no documentados en la guía (los montos del swap: `baseAmount`, `quoteAmount`; `failureReason`) siguen un nombre supuesto. Hay que verificarlos contra el MCP real antes de conectarlo.

## Implicancias para Belo Zap
- La conversión de Andrea es real en el MCP: USDC → **COLt**.
- El reparto en impuestos y ahorro no puede ejecutarse en alcancías con el MCP actual. En la demo queda simulado; en el pitch, "lo que habilitaría su próxima versión".
- Congelar tarjeta tampoco está en el MCP actual: en la demo queda simulado.
- No usar ni mostrar `yield.rate` ni lo ganado (precedente de la CNV).
