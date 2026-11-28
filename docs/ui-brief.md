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
| 0 | **Inicio al estilo Belo:** saldo por moneda (USDC y COLt), últimos movimientos y barra de navegación. Las otras pestañas se ven pero no llevan a nada (o muestran "Próximamente"). La **tarjeta de Belo Zap** es la entrada a todo el flujo: primero "Configura tus reglas"; cuando llega el cobro, "Llegó tu cobro de USD 3.000, te propongo un reparto". Cuando Belo confirma la conversión, el saldo se actualiza | `saldos.json`, `movimientos.json` | Abrir la tarjeta de Belo Zap |
| 1 | **Tus reglas:** impuestos %, ahorro %, gastos fijos del mes, límite para destinos nuevos y escudo de urgencia | `reglas.json` | Guardar; editar cada valor |
| 2 | **Propuesta de reparto:** cobro recibido y reparto en 4 partes (impuestos, ahorro, convertir, libre). La explicación termina con un hecho: cuánto sigue en dólares en Belo ("USD 1.800 siguen en dólares en tu cuenta de Belo, listos para cuando los necesites"). **No muestres `fugaEvitada` como costo ni como "pagarías de más"**: queda en el contrato solo por compatibilidad. `simularCobro` devuelve un `ResultadoCobro`: si `tipo` es `"propuesta"` se muestra la propuesta; si es `"sin_propuesta"` (cobro bajo el umbral) va una tarjeta informativa; si es `"escalado"`, un aviso ámbar con las señales | `propuesta-pendiente.json`, `cobro-bajo-umbral.json`, `cobro-escalado.json` | **Aprobar** (principal) · Ajustar (vuelve a reglas y llama a `ajustar`) · Rechazar |
| 2b | **Aprobación en Belo:** tras Aprobar, la operación queda `"esperando_aprobacion"`. Se muestra el link de Belo y un campo para el código del correo (ver "Aprobación en Belo" abajo) | `propuesta-esperando-aprobacion.json`, `escudo-esperando-aprobacion.json` | **Escribir el código** (`aprobarConCodigo`) · Abrir link |
| 3 | **Confirmación + explicación:** qué se hizo, saldo resultante y "de dónde salió cada número" (traza de agentes) | `propuesta-confirmada.json`, `traza.json` | Ver detalle de la traza |
| 4 | **Escudo, alerta:** el pedido sospechoso mostrado **como cita** (no como orden), las señales de riesgo en lista y la explicación | `escudo-bloqueado.json` | **Congelar tarjeta** (simulado: el MCP real de Belo no lo tiene) · "Fui yo, revisar" |
| 5 | **Escudo, envío normal:** el envío legítimo listo para aprobar. **Aprobar** llama a `aprobarEnvio(revision.id, revision.llaveIdempotencia)` y **Rechazar** a `rechazarEnvio(revision.id)`. Después de aprobar, vuelve a pedir saldos y movimientos | `escudo-ok.json`, `escudo-enviado.json` | **Aprobar** · Rechazar |
| — | **Chat o caja de pedido** donde se escribe "mándale 300 a mi mamá" | — | Enviar |

Cada pantalla necesita sus estados **vacío, cargando y error**. Si un estado llega como `desconocida`, el mensaje es "Estamos confirmando tu operación…", nunca "falló".

**Inicio: ya está en el contrato.** `obtenerSaldos()` devuelve USDC en centavos, COLt en unidades enteras (1 COLt = 1 peso) y `totalEnUsd`, que lo calcula la lógica. `obtenerMovimientos(limite?)` devuelve los últimos movimientos, del más nuevo al más viejo. Mocks: `saldos.json` y `movimientos.json`. Cuando una operación llega a `"confirmada"`, vuelve a pedir los saldos: ya reflejan la conversión. **Ningún saldo ni total se escribe ni se calcula en la UI.**

## Aprobación en Belo (así funciona el MCP real)
En Belo, nada se mueve con un solo clic. **Aprobar** en Belo Zap hace que el agente cotice y confirme en Belo; después la persona aprueba en Belo con un código que le llega por correo. La UI lo muestra así:
1. **Aprobar** (`aprobar` o `aprobarEnvio`) devuelve `estado: "esperando_aprobacion"` con `aprobacionBelo`, que trae **todo lo que muestra la tarjeta de Belo, ya calculado**:
   - `recibe` (`{ monto, moneda }`) y `descuenta` (`{ monto, moneda, origen }`). En USDC el monto va en centavos; en COLt, en unidades;
   - `precio`: texto listo, por ejemplo `"1 USDC = 4.000 COLt"` (`null` en envíos);
   - `destino`: solo en envíos, por ejemplo `"Mamá (belotag $marthab)"`;
   - `comision`: `{ monto, moneda }` en envíos. En conversiones es `null` y `notaComision` dice `"Incluida en el precio"`;
   - `link`, `venceEn` (15 minutos) y, **solo en la simulación**, `codigoDemo`.

   Muestra: "Aprueba en Belo con el código que te llegó por correo", la tarjeta con esos datos, el link, una cuenta regresiva hasta `venceEn` y un campo para el código. En la demo, muestra `codigoDemo` como si fuera el correo (por ejemplo: "Correo de Belo: tu código es 482913"), marcado como simulado.
2. Al escribir el código, llama a `aprobarConCodigo(id, codigo)`. Con un código incorrecto lanza error ("Código incorrecto"): muéstralo en el campo y deja reintentar. Si va bien, devuelve `"procesando"`.
3. Llama a `consultarOperacion(id)` cada 1 o 2 segundos mientras siga `"procesando"` (en la simulación se liquida en la primera consulta). Termina en `"confirmada"` (muestra la pantalla 3 y vuelve a pedir saldos y movimientos) o `"fallida"`.
4. Si pasan los 15 minutos sin código, `consultarOperacion` devuelve `"cancelada"` con la explicación "El link de aprobación de Belo venció…": no se movió nada.
5. `consultarOperacion` devuelve `{ tipo: "propuesta", propuesta }` o `{ tipo: "envio", revision }`, según la operación.
6. **Si Aprobar devuelve `"pendiente"` con montos nuevos:** la cotización de Belo venció y el precio cambió más de 2 %. La explicación lo dice ("La cotización de Belo cambió…"). Muestra los montos nuevos y deja que la persona apruebe de nuevo. Con un cambio de 2 % o menos, la cotización se renueva sola y se sigue al link.

**Recargar sin perder el estado:** `obtenerPropuesta(id)` y `obtenerRevision(id)` son instantáneos (no llaman a la IA ni a Belo) y devuelven lo guardado, o `undefined` si no existe. Úsalos al volver a una pantalla o al recargar.

**Textos:** todo va en tuteo neutro ("abre", "confirma", "¿lo apruebas?"), nunca voseo. Un test de la lógica falla si aparece voseo en plantillas, prompts, mocks o en este brief.

**Lo simulado:** congelar la tarjeta y apartar impuestos y ahorro en alcancías no existen en el MCP actual de Belo. En la demo, congelar funciona como simulación; impuestos y ahorro quedan apartados en USDC y la traza lo dice. La conversión es USDC → **COLt** (el peso colombiano en Belo).

## Textos de la IA: primero la decisión, después el texto
La IA solo redacta la explicación, y tarda entre 2 y 4 segundos. Nada espera por ella: los números, la decisión y los botones llegan al instante. El texto de la IA reemplaza a la plantilla cuando llega.

**Propuesta del cobro (pantalla 2)**
1. `simularCobro(monto)` responde al instante. Si `tipo` es `"propuesta"`, muestra la tarjeta completa: números, `explicacion` (la plantilla) y los botones **habilitados**.
2. Sin bloquear nada, llama a `completarPropuesta(propuesta.id)`. Cuando responda, **reemplaza solo el texto** (`explicacion`) con un fundido suave. No hace falta spinner; como mucho, una marca sutil de "redactando…".
3. Si la persona ya aprobó, rechazó o ajustó antes de que llegue el texto, `completarPropuesta` devuelve la propuesta en su estado nuevo: muestra la respuesta de esa acción, no el texto viejo. Regla simple: **si `estado` ya no es `"pendiente"`, ignora el texto de la IA**.
4. `ajustar` funciona igual: responde al instante con la propuesta nueva, y luego se llama a `completarPropuesta` con su id.

**Escudo (pantallas 4 y 5)**
1. `revisarEnvio(texto)` responde en menos de 100 ms con la decisión de las reglas: `estado`, `senales`, `puedeCongelarTarjeta` y la explicación de plantilla. **La alerta roja y el botón Congelar salen de inmediato.**
2. Luego llama a `completarRevision(revision.id)` y reemplaza `explicacion` cuando llegue.
3. La IA puede **endurecer** la decisión: algo `"pendiente"` puede volver como `"bloqueada"` (por ejemplo, si leyó una cuenta nueva). Si pasa, cambia la tarjeta a alerta roja. Nunca pasa al revés: un bloqueo no se levanta.
4. **Aprobar un envío** (`aprobarEnvio`) puede tardar lo que falte de la IA, porque espera su decisión final antes de mover plata: muestra "Enviando…" en el botón. Puede devolver:
   - `"esperando_aprobacion"`: el envío quedó pedido en Belo; sigue con "Aprobación en Belo";
   - `"bloqueada"`: las reglas actuales ya no lo permiten; se muestra como alerta;
   - `"desconocida"`: "Estamos confirmando tu operación…";
   - `"fallida"`: por ejemplo, sin saldo.

   Con una revisión `"bloqueada"`, `aprobarEnvio` lanza un error: no muestres el botón Aprobar en la alerta roja.

**Para las dos:** pedir el texto dos veces no llama dos veces a la IA, así que se puede llamar sin miedo, por ejemplo al volver a la pantalla. Sin key de IA, o si la IA falla o inventa una cifra, `completar…` devuelve la plantilla y la demo funciona igual. Los mocks no cambian: el texto completado tiene la misma forma que el inicial.

## Orden de la demo (así se presenta)
Inicio → tarjeta de Belo Zap → Reglas → vuelve al inicio y llega el cobro → propuesta → Aprobar → código de Belo → confirmación con traza → inicio con el saldo actualizado → llega el pedido de estafa → alerta roja → Congelar → envío a mamá → Aprobar → código de Belo.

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
- [ ] La propuesta y la alerta roja aparecen sin esperar a la IA; el texto se reemplaza después (`completarPropuesta` / `completarRevision`).
- [ ] Se ve bien a 390 px.
- [ ] No hay logo, íconos, capturas ni archivos de Belo; la nota "Concepto de integración en la app de Belo" está visible.
- [ ] Ningún commit menciona a Claude.
