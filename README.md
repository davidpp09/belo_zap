# Belo Zap

**La nómina propia del freelancer, dentro de Belo.** Cuando te pagan en dólares, Belo Zap te propone cuánto apartar para impuestos, ahorro y tus metas, convierte a pesos solo lo que necesitas para tus gastos y frena las estafas antes de que salga un peso. Nada se mueve sin tu aprobación.

Hackathon 30X · Reto Belo · Banca agéntica.

**Pruébalo:** [belo-zap.vercel.app](https://belo-zap.vercel.app) (datos 100 % simulados).

---

## El problema

Para muchos freelancers de Latinoamérica, la billetera es un **pasamanos**: entra el pago en dólares y en pocas horas el dinero ya salió. Se convierte todo a pesos de golpe, no queda nada para los impuestos y el ahorro depende de la fuerza de voluntad. Y cuando llega un mensaje urgente ("cambia ya y mándalo a esta cuenta"), no hay nada entre la persona y el error.

Belo quiere dejar de ser un pasamanos y ser **donde vive la plata**. Belo Zap es esa capa: un agente que organiza cada cobro según las reglas de la persona, sin quitarle el control.

## El objetivo

Con Belo Zap, cada cobro deja una parte en Belo, según las reglas de cada persona: **ordenada, protegida y con un propósito**. Las cifras que respaldan el problema están en la sección "Fundamentos" de [la presentación](https://belo-zap.vercel.app/presentacion).

## Cómo funciona

1. **Entra un cobro.** Belo Zap lee el movimiento y arma una propuesta de reparto según tus reglas: impuestos, ahorro, la parte para tu meta, lo que hay que convertir a pesos para los gastos fijos del mes y lo que queda libre. Cada número trae de dónde salió (el ID del movimiento).
2. **Tú apruebas.** Una tarjeta, un botón. Si apruebas, el agente pide la cotización y la confirmación en Belo, y Belo te pide aprobar con el código que llega por correo, como en la app real. Si la cotización venció, se pide una nueva; si el monto cambia más de 2 %, se vuelve a preguntar.
3. **El escudo frena las estafas.** Si alguien pide un envío urgente, a un destino sin historial o por encima de tu límite, el escudo lo bloquea, te explica por qué y te ofrece congelar la tarjeta. Un envío normal (a alguien a quien ya le enviaste) pasa a tu aprobación.
4. **Metas.** Creas una meta ("Viaje a Brasil · USD 800 para junio"). Con tu historial, Belo Zap calcula tu ingreso y gasto promedio y te propone cuánto apartar de cada cobro para llegar a tiempo. Ves cuánto llevas, cuánto falta y si vas a tiempo. Al cumplirla, ves cuánto llegaría por Pix, sin confirmar nada.

## Arquitectura: la IA explica, las reglas deciden, los montos los escribe Belo

- **Las reglas deciden.** Todo lo que toca dinero es código determinista, con montos en centavos enteros (nunca `float`). La fórmula del reparto, los límites del escudo y el aporte a la meta se validan en código, no en el prompt.
- **Los montos los escribe Belo.** Los pesos que recibes salen de la cotización de Belo (`belo_preview_swap`), no de un cálculo propio ni del modelo. La aprobación final es la de Belo: link y código por correo.
- **La IA explica.** El modelo solo redacta la explicación en lenguaje simple a partir de números ya calculados, e interpreta el texto de un pedido de envío. Un agente revisor rechaza cualquier texto con un número que el código no calculó, y si la IA falla, se usa una plantilla. La IA puede endurecer una decisión del escudo, nunca ablandarla.

Una **granja de agentes** con contratos tipados y traza de quién hizo qué:

| Agente | Qué hace |
|---|---|
| Orquestador | Recibe el evento, arma el plan y fija los límites |
| Explorer | Lee movimientos y saldos; devuelve hallazgos con evidencia |
| Shadow | Recalcula cada cifra contra la fuente; si no coincide, escala |
| Juez | Aplica las reglas de la persona y del reto: proponer, bloquear o escalar |
| Persona | Aprueba o rechaza. Sin su aprobación, nada se ejecuta |

**Núcleo determinista:**
- máquina de estados como única fuente de verdad (`pendiente → esperando aprobación → procesando → confirmada | fallida | cancelada`); un corte de conexión queda **desconocida**, nunca "fallida";
- llave de idempotencia en cada operación: aprobar dos veces no ejecuta dos veces;
- reintentos con espera creciente y cola de fallos.

**Las reglas del reto, en código:**

| Regla | Cómo se cumple |
|---|---|
| Solo datos simulados | La demo pública usa solo datos simulados, con un simulador que tiene la misma forma que el MCP de Belo |
| Reglas claras | La persona define porcentajes, gastos fijos, límites del escudo y metas |
| Control humano | Ninguna operación sin aprobación en Belo Zap y en Belo |
| Transparencia | Cada propuesta explica qué, por qué y con cuánta plata, con evidencia |
| Sin promesas | No se prometen rendimientos ni se predice el tipo de cambio; las metas dicen "es un cálculo, no una promesa" |

**El simulador imita el MCP real de Belo:** mismos nombres de herramientas, montos en texto, cotizaciones que vencen y aprobación por link con código ([docs/mcp-real.md](docs/mcp-real.md)). Pasar al MCP real cambia un solo punto: el adaptador ([lib/mcp/adaptador.ts](lib/mcp/adaptador.ts)).

## Cómo probarlo en Vercel

En [belo-zap.vercel.app](https://belo-zap.vercel.app), con la etiqueta "Modo demo · datos simulados":

1. **Simular cobro** → mira la propuesta de reparto y su explicación.
2. **Aprobar** → en "Aprueba en Belo" escribe el código del correo simulado que aparece en pantalla → "Listo, se hizo el reparto".
3. **Enviar** → elige "Pedido urgente" → el escudo lo frena y explica por qué.
4. **Enviar** → elige "Envío a mamá" → apruébalo con el código → "Listo, se envió".
5. **Metas** → crea una meta, simula un cobro y mira la línea de la meta en el reparto y tu progreso.

Para empezar de cero, borra los datos del sitio en el navegador (todo vive en `localStorage`).

## Modo conectado (solo local, con una cuenta real de Belo)

Lee los saldos y movimientos de una cuenta real y cotiza con el precio de Belo. **Nunca confirma operaciones: la plata no se mueve.**

1. `npm install` y, en `.env.local`, `BELO_MODO_REAL=1` (nunca en Vercel).
2. `npm run demo` (escucha solo en `127.0.0.1`) y abre `http://localhost:3000/api/belo/login`. Inicia sesión en Belo y acepta los permisos.
3. **La sesión dura 1 hora:** conéctate justo antes de la demo. Si vence, la app vuelve a datos simulados y muestra "Conectar con Belo".

Cómo está protegido:
- **Lista cerrada de herramientas:** solo leer saldos y movimientos y cotizar. Cualquier `belo_confirm_*` lanza un error (con prueba).
- **Permisos mínimos:** lectura y el permiso con el que Belo deja cotizar; nunca el de transferir.
- **Solo local:** las rutas `/api/belo/*` responden 404 fuera de localhost o sin `BELO_MODO_REAL=1`, y rechazan peticiones de otras páginas.
- **El token vive solo en el servidor local**, fuera del proyecto y de git. El navegador nunca habla con Belo.
- **Privacidad:** nombres de contrapartes y direcciones no salen del servidor.
- **Transparencia:** la app marca si cada cotización es real o simulada.

## Correrlo en local

```bash
npm install
npm run dev     # http://localhost:3000 (solo 127.0.0.1)
npm test        # pruebas (Vitest)
npm run build
```

Las keys de IA son opcionales (ver `.env.example`). Sin key, la app usa plantillas y funciona igual.

## Stack

Next.js 16 · TypeScript · Tailwind · Vitest (más de 500 pruebas, con los casos del PRD) · SDK de MCP para el modo conectado · proveedor de IA intercambiable (OpenAI por defecto; también Gemini, DeepSeek o Claude).

## De la demo a producción

- **Servidor:** hoy la lógica corre en el navegador con `localStorage`. En producción, el mismo servicio (`ApiBeloZap`) vive en un servidor y la UI lo llama por HTTP, sin cambiar sus pantallas.
- **Login por usuario** con el OAuth de Belo y renovación de sesión.
- **Base de datos** para propuestas, trazas y llaves de idempotencia auditables.
- **Permisos de operación** solo cuando la persona los active, y confirmación con `belo_confirm_*` tras su aprobación en Belo.
- **Metas con alcancías reales** de Belo cuando su API permita escribir en ellas.

## Equipo

Equipo Daluss: David (lógica, granja de agentes y conexión con Belo) y Samuel (UI/UX).

Producto: [docs/prd.md](docs/prd.md) · UI: [docs/ui-brief.md](docs/ui-brief.md) · Contrato: [lib/contrato.ts](lib/contrato.ts)
