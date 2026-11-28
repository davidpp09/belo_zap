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
5. El link vence a los **15 minutos**. La cotización es otra cosa: vence a los ~65 s (medido el 28 nov 2026 con la cuenta real) (ver "Respuesta de `belo_preview_swap`").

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
| `belo_preview_swap` | `pairCode`* (cripto/base primero, ej. `USDC/MEXt`), `type`* (BUY o SELL), `quoteCurrency`*, `quoteAmount`* | `id`, `status`, `pairCode`, `type`, `price`, `baseAmount`, `quoteAmount`, `expiresAt` (sin `fee`; ver abajo) |
| `belo_preview_transfer` | `address`*, `addressType`* (on-chain, CVU, CBU, ALIAS, QR, BELOTAG, EMAIL, USER, DEPAY_QR), `currency`*, `quoteAmount`*, `quoteCurrency` | `id`, `amount` que recibe el destino, `fee`, `exchangeRate`, `expiresAt` y `debits` |
| `belo_preview_pix_payout` | `address`*, `amount`* (BRL) | `id`, `brlAmount`, `recipientName`, `fee`, `exchangeRate`, `expiresAt` y `debits` |

### Ejecución (mueven dinero, piden aprobación; irreversibles)
| Herramienta | Parámetros |
|---|---|
| `belo_confirm_swap` | `transactionId`*, `waitForApproval` |
| `belo_confirm_transfer` | `transactionId`*, `waitForApproval` |
| `belo_confirm_pix_payout` | `transactionId`*, `waitForApproval` |
| `belo_accept_pix_payout_terms` | `acceptedTerms`* (`true`), `requestId`, `waitForApproval` |

### Respuesta de `belo_preview_swap` (observado el 28 nov 2026)
Pedido: `pairCode: "USDC/MEXt"`, `type: "BUY"`, `quoteCurrency: "MEXt"`, `quoteAmount: "20"`. Respuesta exacta:

```json
{"id":"<uuid>","status":"pending","pairCode":"USDC/MEXt","type":"BUY","price":"19.916675211363169772","baseAmount":"1.004183","quoteAmount":"20","expiresAt":"<ISO>"}
```

- **`pairCode`:** primero la cripto (la base) y después la moneda local: `USDC/MEXt`.
- **`type: BUY`:** comprar la base (USDC) pagando con la moneda local. `quoteCurrency` es la moneda en la que va `quoteAmount` (acá, MEXt).
- **`price`:** moneda local por 1 USDC, con muchos decimales (18). **La cotización vence a los ~65 s** (medido con la cuenta real; antes suponíamos 30 s).
- **Montos:** `quoteAmount` es lo pedido, tal como se envió (`"20"`). `baseAmount` es la otra punta, en USDC con 6 decimales: `baseAmount = quoteAmount / price` (20 / 19,9167 = 1,004183).
- **Sin `fee`:** la comisión parece incluida en el precio.
- **`status: "pending"`:** es el estado de la cotización, no de una transacción. El `id` es un uuid y es el `transactionId` para `belo_confirm_swap`.
- **Para Andrea:** `pairCode: "USDC/COLt"`, `type: "SELL"`, `quoteCurrency: "USDC"`, `quoteAmount` = USDC que vende. **Supuesto (no observado):** `baseAmount` es lo que recibe en COLt (`quoteAmount × price`), por simetría con el BUY.
- **En Belo Zap:**
  - El simulador devuelve esta misma forma (uuid, `status`, `price` con 18 decimales, sin `fee`) y la cotización vence a los 65 s, como la real; el link de aprobación, a los 15 min. Soporta el SELL de Andrea y el BUY observado.
  - El adaptador lee los decimales en forma exacta (BigInt): la tasa de la estimación se redondea a 2 decimales y lo que se recibe sale de `baseAmount`, en COLt enteros.
  - **La propuesta muestra la cotización real** (los COLt de `baseAmount`) y se guarda. Al aprobar dentro de los 65 s se confirma esa misma cotización. Si venció, se pide una nueva para la misma operación (misma llave) y se actualizan los montos. Con un cambio de 2 % o menos se sigue al link sin preguntar; con más de 2 %, la propuesta vuelve a `"pendiente"` con los montos nuevos y la persona aprueba de nuevo.

### Errores (observado el 28 nov 2026)
- **`belo_preview_swap` sin saldo:** el preview **valida el saldo antes de cotizar** y responde un error de **texto plano (no JSON)** en tres partes:
  1. mensaje: `Insufficient balance for this operation`;
  2. un `hint` con una sugerencia;
  3. `code: insufficient_funds`.
- **Cómo lo manejamos:**
  - **Simulador** (`lib/mcp/belo/errores.ts`): imita ese texto (`mensaje\nHint: …\ncode: insufficient_funds`), sin crear la cotización. El texto del hint es aproximado.
  - **Adaptador** (`lib/mcp/errores.ts`): lee el `code:` de cualquier error de herramienta y lo convierte en `ErrorNegocioBelo`, con un mensaje en español para la persona ("No te alcanza el saldo para esta operación"). El texto crudo del MCP no sale del adaptador. Un `code` desconocido se muestra como "Belo no pudo hacer esta operación".
  - **Cortes de red:** no traen `code:`, se dejan pasar como están y se reintentan.
- **Supuesto:** que `belo_preview_transfer` falla igual sin saldo. No se observó; la simulación lo hace así.
- **Liquidación:** si una operación aprobada ya no tiene saldo al liquidarse (`failureReason: insufficient_funds` en `belo_get_transaction`, nombre de campo supuesto), queda `"fallida"` con el mismo mensaje en español.
- **Consecuencia para la tasa:** como el preview pide saldo, cotizar 1 USDC para conocer la tasa falla si queda menos de 1 USDC. El adaptador usa la última tasa conocida en esa sesión; si no hay ninguna (página recién cargada y sin saldo), avisa en español.

### Modo conectado de Belo Zap (observado el 28 nov 2026, cuenta real de David)
Hallazgos al conectar `belo-real` con una cuenta real, desde el servidor local y por OAuth propio (no desde Claude Code):

- **Forma real de las respuestas** (distinta de la que imitaba el simulador):
  - `belo_get_balances` → `{ data: [{ currencyCode, name, type, decimals, available, earned, yield }] }`, una entrada por moneda (12), sin `updatedAt`. El simulador usaba `{ balances: [{ currency, amount }] }`.
  - `belo_list_transactions` → `{ data: [...], pagination: { total, limit, currentPage, nextPage, prevPage } }`. Cada movimiento trae `receipt` (con `counterparty`, `fee`, `conversion`, `transactionHash`…), `approval` y `updatedAt`. El simulador usaba `transactions` y `pagination: { page, limit, total, totalPages }`.
  - **Cómo lo manejamos:** el filtro de privacidad (`lib/belo-real/privacidad.ts`) acepta las dos formas y siempre entrega la del simulador; `totalPages` se calcula con `ceil(total / limit)`. El `receipt` completo (contraparte incluida) nunca sale del servidor.
- **`belo_preview_swap` necesita `swaps:execute`.** Con solo `account:read transactions:read` Belo ni lista la herramienta (`MCP error -32602: Tool belo_preview_swap not found`). No existe un permiso de solo cotizar (ver `scopes_supported` en `/.well-known/oauth-protected-resource`). Por eso el login pide `swaps:execute` y la lista cerrada (`lib/belo-real/herramientas.ts`) bloquea `belo_confirm_*`. Nunca se pide `transfers:initiate`: las transferencias siguen simuladas.
- **El login queda atado al host con que se hizo.** El cliente OAuth se registra con el redirect exacto (`http://localhost:3000/api/belo/callback` o `http://127.0.0.1:3000/...`). Si después se abre la app por el otro host, el servidor no reconoce el registro y pide entrar de nuevo. Usar siempre `localhost:3000`. Si cambian los permisos pedidos, el cliente también se registra de nuevo y el token viejo se descarta.
- **La sesión real dura 1 hora.** El token no devuelve `offline_access` en su `scope`, aunque sí trae `refresh_token` (con vencimiento a 7 días). Al vencer el token de acceso, la renovación falla con `invalid_grant` (observado a las 22:13 UTC del 28 nov 2026). Hay que iniciar sesión justo antes de cada demo.
  - **Cómo lo manejamos:** el proveedor OAuth implementa `invalidateCredentials`: con `invalid_grant` se borra el token, `/api/belo/estado` responde `conectado: false` y la UI ofrece "Conectar con Belo". La app sigue con datos simulados, sin errores 502.
- **El navegador puede pedir dos veces la vuelta del login** con el mismo `code` y `state`. La segunda ya no tiene `state` en curso: si el `state` es el último usado y hay tokens, se responde `?belo=conectado`.

### Monedas disponibles
BTC, ETH, USDT, USDC, SOL y las stablecoins locales de Twin Finance: BRAt, ARGt, MEXt, CHLt, **COLt (peso colombiano)**, BOLt y PERt.

## Mapa con nuestro adaptador simulado
Desde el 28 nov, `lib/mcp/belo/simulado.ts` imita estas herramientas con sus nombres, formas (montos en texto) y flujo de aprobación. `lib/mcp/adaptador.ts` las traduce al dominio. Para usar el MCP real hay que reemplazar solo la simulación por un cliente real con la misma interfaz (`ClienteBelo`).

| Belo Zap (adaptador) | MCP real | Estado en la simulación |
|---|---|---|
| `saldos()` | `belo_get_balances` | Imitado. Se ignoran `yield` y `earned` (CNV) |
| `movimientos()` | `belo_list_transactions` (paginado) | Imitado |
| `contactos()` | `belo_list_contacts` | Imitado |
| `tasaUsdColt()`, `pedirConversion()` | `belo_preview_swap` (`USDC/COLt`, SELL, `quoteCurrency: USDC`) | Imitado con la forma exacta observada |
| `pedirEnvio()` | `belo_preview_transfer` (BELOTAG o EMAIL) | Imitado |
| `confirmar()` | `belo_confirm_swap` / `belo_confirm_transfer` → `awaiting_approval` | Imitado, con vencimiento de 15 min |
| `consultar()` | `belo_get_transaction` → `pending` / `success` / `failed` | Imitado |
| `aprobarConCodigoSimulado()` | Link de aprobación de Belo + código por correo | **Simulado** (`simulado_aprobar_link`, `simulado_leer_codigo`) |
| Historial de destinos del escudo | `belo_list_contacts` + `belo_list_transactions` (type transfer) | Imitado: conocido = contacto con envíos previos |
| `congelarTarjetaSimulado()` | **No existe en el MCP actual** | **Simulado** (`simulado_congelar_tarjeta`) |
| Apartar impuestos y ahorro | **Alcancías: solo lectura** (`belo_list_vaults`, `belo_get_vault`). No hay herramienta para crear ni mover a alcancías | **Simulado:** quedan en USDC y la traza lo dice |

Los montos del swap (`baseAmount`, `quoteAmount`) ya están confirmados con la respuesta observada. Queda por verificar contra el MCP real: `failureReason` (nombre supuesto), qué es `baseAmount` en un SELL con `quoteCurrency: USDC` y la forma de los errores de `belo_preview_transfer`.

## Implicancias para Belo Zap
- La conversión de Andrea es real en el MCP: USDC → **COLt**.
- El reparto en impuestos y ahorro no puede ejecutarse en alcancías con el MCP actual. En la demo queda simulado; en el pitch, "lo que habilitaría su próxima versión".
- Congelar tarjeta tampoco está en el MCP actual: en la demo queda simulado.
- No usar ni mostrar `yield.rate` ni lo ganado (precedente de la CNV).
