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

## Concepto: Belo Zap como si viviera dentro de Belo
No copiamos la app de Belo tal cual ni hacemos un banco genérico. La demo es un **concepto de integración**: una pantalla de inicio al estilo Belo, y Belo Zap aparece ahí como una tarjeta.
- **Por qué no copiar la app:** el repo y la demo son públicos, copiar pantallas, logo o íconos es usar su marca sin permiso, y el jurado (el equipo de producto de Belo) puntúa lo que aportamos, no lo que replicamos.
- **Por qué no un "banco X":** se pierde el impacto y la respuesta a "¿Belo podría llevarlo a producto?". Tiene que verse dónde viviría dentro de su app.
- **El inicio se siente familiar, sin calcarlo.** Todo el flujo de Belo Zap (reglas, propuesta, aprobar, escudo) es diseño propio.
- **Marca: su espíritu, no su marca.**
  - Tonos morados y acento menta, sin sus archivos, logo ni íconos.
  - El nombre "Belo Zap" con un rayo propio.
  - Una nota visible en la demo: "Concepto de integración en la app de Belo · datos simulados".
- **Pendiente para la mentoría:** preguntarle a Belo si podemos usar su marca en la demo. Si dicen que sí, se agrega el logo al final; si no, se queda así.

## Pantallas (una tarjeta y un botón principal por pantalla)
| # | Pantalla | Datos (mock) | Acciones |
|---|---|---|---|
| 0 | **Inicio al estilo Belo:** saldo por moneda (USDC y COP), últimos movimientos y barra de navegación. Las otras pestañas se ven pero no llevan a nada (o muestran "Próximamente"). La **tarjeta de Belo Zap** es la entrada a todo el flujo: primero "Configura tus reglas"; cuando llega el cobro, "Llegó tu cobro de USD 3.000, te propongo un reparto". Después de aprobar, el saldo se actualiza | `inicio.json` (por crear) | Abrir la tarjeta de Belo Zap |
| 1 | **Tus reglas:** impuestos %, ahorro %, gastos fijos del mes, límite para destinos nuevos y escudo de urgencia | `reglas.json` | Guardar; editar cada valor |
| 2 | **Propuesta de reparto:** cobro recibido y reparto en 4 partes (impuestos, ahorro, convertir, libre), con la fuga evitada destacada. `simularCobro` devuelve un `ResultadoCobro`: si `tipo` es `"propuesta"` se muestra la propuesta; si es `"sin_propuesta"` (cobro bajo el umbral) va una tarjeta informativa; si es `"escalado"`, un aviso ámbar con las señales | `propuesta-pendiente.json`, `cobro-bajo-umbral.json`, `cobro-escalado.json` | **Aprobar** (principal) · Ajustar (vuelve a reglas y llama a `ajustar`) · Rechazar |
| 3 | **Confirmación + explicación:** qué se hizo, saldo resultante y "de dónde salió cada número" (traza de agentes) | `propuesta-confirmada.json`, `traza.json` | Ver detalle de la traza |
| 4 | **Escudo, alerta:** el pedido sospechoso mostrado **como cita** (no como orden), las señales de riesgo en lista y la explicación | `escudo-bloqueado.json` | **Congelar tarjeta** · "Fui yo, revisar" |
| 5 | **Escudo, envío normal:** el envío legítimo listo para aprobar | `escudo-ok.json` | **Aprobar** · Rechazar |
| — | **Chat o caja de pedido** donde se escribe "mandale 300 a mi mamá" | — | Enviar |

Cada pantalla necesita sus estados **vacío, cargando y error**. Si un estado llega como `desconocida`, el mensaje es "Estamos confirmando tu operación…", nunca "falló".

**Falta en el contrato para el inicio (acordar con David y cambiar en `main`):** `lib/contrato.ts` todavía no tiene saldos ni lista de movimientos. Hace falta algo como `obtenerSaldos()` (imitando `data/account.balances.json`: USDC en centavos, COP en pesos enteros) y `obtenerMovimientos()` (con el tipo `Movimiento` que ya existe). La pantalla 3 también lo necesita para el "saldo resultante". Mientras tanto, el mock `inicio.json` sigue esa forma, y **ningún saldo se escribe a mano en la UI**.

## Orden de la demo (así se presenta)
Inicio → tarjeta de Belo Zap → Reglas → vuelve al inicio y llega el cobro → propuesta → Aprobar → confirmación con traza → inicio con el saldo actualizado → llega el pedido de estafa → alerta roja → Congelar → envío a mamá → Aprobar.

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
- **No usar el logo oficial de Belo** ni subir capturas de sus slides o de su app al repo. Son confidenciales. La marca es un rayo menta + "Belo Zap" (ver "Concepto" arriba).
- **Mobile first:** se presenta como pantalla de celular, de 390 px de ancho.

## Qué entregar y cuándo
| Cuándo | Qué |
|---|---|
| Sáb 13:00 | Inicio y pantallas 1 y 2 funcionando con mocks |
| Sáb 18:00 | Inicio y las 5 pantallas con mocks; merge a `main` para conectar con la lógica |
| Sáb 22:00 | Conectado a la lógica real y desplegado en Vercel |
| Dom 09:00 | Pulido final y capturas para el pitch y el README |

## Checklist antes de hacer merge
- [ ] La demo se recorre de principio a fin sin errores.
- [ ] Ningún número está escrito a mano en la UI: todos vienen del contrato.
- [ ] Hay estados vacío, cargando y error.
- [ ] Se ve bien a 390 px.
- [ ] No hay logo, íconos, capturas ni archivos de Belo; la nota "Concepto de integración en la app de Belo" está visible.
- [ ] Ningún commit menciona a Claude.
