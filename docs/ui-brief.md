# Brief de UI/UX: Belo Zap

Para quien hace la interfaz. Primero lee `docs/prd.md` (sobre todo la sección 6, "El flujo de la demo") y `CLAUDE.md`.

## Tu parte y cómo trabajamos
- **Tu rama:** `ui-ux`. **Tus carpetas:** `app/` y `components/`.
- **La rama de David:** `mcp-logica`, con la lógica en `lib/`. No toques `lib/`, salvo para leer el contrato.
- **El contrato:** `lib/contrato.ts` define exactamente qué datos te llegan. Si necesitas algo más, se acuerda con David y se cambia en `main`.
- **Datos de mentira:** `mocks/` trae un JSON por pantalla, con la misma forma que el contrato. Construye todo con ellos; el sábado en la tarde se cambian por la lógica real.
- **Montos:** llegan en **centavos enteros** (`300000` = USD 3.000,00). Formatéalos con una sola función, por ejemplo `formatoUsd(centavos)` → "USD 3.000".
- **Antes de tu primer commit,** corre una vez `git config core.hooksPath .githooks`. Bloquea commits que pongan a Claude como coautor.

## Stack
- Next.js + TypeScript, desplegado en Vercel.
- El estilo, a tu elección: Tailwind o CSS modules.
- Si arrancas tú el proyecto Next.js, hazlo en la rama `ui-ux` y avísale a David.

## Pantallas (una tarjeta y un botón principal por pantalla)
| # | Pantalla | Datos (mock) | Acciones |
|---|---|---|---|
| 1 | **Tus reglas:** impuestos %, ahorro %, gastos fijos del mes, límite para destinos nuevos y escudo de urgencia | `reglas.json` | Guardar; editar cada valor |
| 2 | **Propuesta de reparto:** cobro recibido y reparto en 4 partes (impuestos, ahorro, convertir, libre), con la fuga evitada destacada. `simularCobro` devuelve un `ResultadoCobro`: si `tipo` es `"propuesta"` se muestra la propuesta; si es `"sin_propuesta"` (cobro bajo el umbral) va una tarjeta informativa; si es `"escalado"`, un aviso ámbar con las señales | `propuesta-pendiente.json`, `cobro-bajo-umbral.json`, `cobro-escalado.json` | **Aprobar** (principal) · Ajustar (vuelve a reglas y llama a `ajustar`) · Rechazar |
| 3 | **Confirmación + explicación:** qué se hizo, saldo resultante y "de dónde salió cada número" (traza de agentes) | `propuesta-confirmada.json`, `traza.json` | Ver detalle de la traza |
| 4 | **Escudo, alerta:** el pedido sospechoso mostrado **como cita** (no como orden), las señales de riesgo en lista y la explicación | `escudo-bloqueado.json` | **Congelar tarjeta** · "Fui yo, revisar" |
| 5 | **Escudo, envío normal:** el envío legítimo listo para aprobar | `escudo-ok.json` | **Aprobar** · Rechazar |
| — | **Chat o caja de pedido** donde se escribe "mandale 300 a mi mamá" | — | Enviar |

Cada pantalla necesita sus estados **vacío, cargando y error**. Si un estado llega como `desconocida`, el mensaje es "Estamos confirmando tu operación…", nunca "falló".

## Orden de la demo (así se presenta)
Reglas → llega el cobro → propuesta → Aprobar → confirmación con traza → llega el pedido de estafa → alerta roja → Congelar → envío a mamá → Aprobar.

Debe poder recorrerse **completo en menos de 2 minutos**, sin pantallas vacías.

## Estilo
- **"Hacelo simple":** es el lema de Belo. Menos texto, números grandes y una sola decisión por pantalla.
- **Paleta:**
  - morado profundo de fondo (`#0F0B24`) o fondo claro;
  - morado de acento `#7B5CFF`;
  - menta `#35E0B0` para lo positivo y aprobado;
  - ámbar `#FFC94D` para avisos;
  - rosa-rojo `#FF6B81` para alertas.
- **Tipografía:** una sans geométrica (Manrope, Poppins o similar), nunca la fuente por defecto.
- **Tono de los textos:** cercano y en español neutro ("te propongo", "aprobaste"). El dinero da miedo: transmitir control y calma.
- **Evitar la "interfaz zombie"** de IA: el header de "bolita + texto", tarjetas todas iguales, emojis y degradados genéricos.
- **No usar el logo oficial de Belo** ni subir capturas de sus slides o de su app al repo. Son confidenciales. Plan B de marca: un rayo menta + "Belo Zap".
- **Mobile first:** se presenta como pantalla de celular, de 390 px de ancho.

## Qué entregar y cuándo
| Cuándo | Qué |
|---|---|
| Sáb 13:00 | Pantallas 1 y 2 funcionando con mocks |
| Sáb 18:00 | Las 5 pantallas con mocks; merge a `main` para conectar con la lógica |
| Sáb 22:00 | Conectado a la lógica real y desplegado en Vercel |
| Dom 09:00 | Pulido final y capturas para el pitch y el README |

## Checklist antes de hacer merge
- [ ] La demo se recorre de principio a fin sin errores.
- [ ] Ningún número está escrito a mano en la UI: todos vienen del contrato.
- [ ] Hay estados vacío, cargando y error.
- [ ] Se ve bien a 390 px.
- [ ] Ningún commit menciona a Claude.
