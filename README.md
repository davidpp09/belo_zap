# Belo Zap

La nómina propia del freelancer dentro de Belo: cuando te pagan en dólares, aparta impuestos y ahorro, convierte solo lo que necesitas y frena las estafas, con tu aprobación en cada paso.

Hackathon 30X · Reto Belo · Banca agéntica. La demo desplegada usa datos 100 % simulados.

- Producto: [docs/prd.md](docs/prd.md)
- UI/UX: [docs/ui-brief.md](docs/ui-brief.md)
- Contrato de datos: [lib/contrato.ts](lib/contrato.ts)
- MCP real de Belo y su mapa con el simulador: [docs/mcp-real.md](docs/mcp-real.md)

## Modo conectado (solo local)

Lee los saldos y movimientos de una cuenta real de Belo y cotiza con su precio. **Nunca confirma operaciones: la plata no se mueve.**

1. En `.env.local`: `BELO_MODO_REAL=1`. No se configura en Vercel.
2. `npm run dev` (escucha solo en `127.0.0.1`) y abre `http://localhost:3000/api/belo/login`. La persona inicia sesión en Belo y acepta los permisos (lectura y convertir).
   - **Usa siempre `localhost:3000`**, también para abrir la app: el login queda atado al host con que se hizo. Si después entras por `127.0.0.1`, Belo pide iniciar sesión de nuevo.
3. **La sesión dura 1 hora.** Belo no da `offline_access`: el token de renovación que entrega no sirve (responde `invalid_grant`). Para una demo, **inicia sesión justo antes de presentar**. Si la sesión vence, la app no falla: borra el token, vuelve a los datos simulados y muestra "Conectar con Belo".
4. La sesión queda en `%LOCALAPPDATA%\belo-zap\sesion.json` (en Mac o Linux, `~/.local/share/belo-zap/`): fuera del proyecto, de git y de carpetas sincronizadas como OneDrive. Para cerrar la sesión, borra ese archivo.

**Para presentar** (más rápido que `npm run dev` y sin la primera compilación): `npm run demo` compila y levanta la app solo en `127.0.0.1`. `npm start` también escucha solo en `127.0.0.1`. Abre `http://localhost:3000` una vez antes de presentar y conéctate a Belo justo antes.

Cómo está protegido:
- **Lista cerrada de herramientas** ([lib/belo-real/herramientas.ts](lib/belo-real/herramientas.ts)): solo `belo_get_balances`, `belo_list_transactions`, `belo_preview_swap` y `belo_preview_transfer`. Cualquier otra, sobre todo `belo_confirm_*`, lanza un error. Hay un test que lo verifica.
- **Permisos mínimos:** el login pide lectura y `swaps:execute`, el único permiso con el que Belo deja cotizar (`belo_preview_swap`). Ese permiso también permitiría confirmar un swap: lo impide la lista cerrada. Nunca pide `transfers:initiate`: las transferencias siguen simuladas.
- **Solo local:** las rutas `/api/belo/*` responden 404 si falta `BELO_MODO_REAL=1` o si la petición no viene de localhost. `npm run dev`, `npm start` y `npm run demo` escuchan solo en `127.0.0.1`, así que nadie de la misma red llega al servidor. `npm run dev:red` (para probar desde el celular) escucha en toda la red: **nunca lo uses con `BELO_MODO_REAL=1`**.
- **Ninguna otra página puede usar la sesión:** si la petición trae un `Origin` que no es local, responde 403; los POST tienen que ser JSON y traer `Origin` local.
- **El navegador nunca habla con Belo** ni ve el token: todo pasa por las rutas del servidor local.
- **Datos personales:** los nombres de contrapartes y las direcciones no salen del servidor; las direcciones van enmascaradas.
- **Respaldo:** si la conexión falla, la app sigue con el simulador y lo avisa.

## De la demo a producción

- **El simulador tiene la misma forma que el MCP real:** mismos nombres de herramientas, montos como texto con decimales, ids uuid, cotizaciones que vencen y aprobación por link con código. Está documentado en [docs/mcp-real.md](docs/mcp-real.md).
- **Un solo punto de cambio:** [lib/mcp/adaptador.ts](lib/mcp/adaptador.ts) traduce cualquier cliente que implemente `ClienteBelo` al dominio de Belo Zap. El modo conectado ya lo usa con un cliente real; el resto de la lógica no se entera.
- **Lo que falta para producción:**
  - **Servidor:** hoy la lógica corre en el navegador y guarda su estado en `localStorage`. En producción, el mismo servicio (`ApiBeloZap`) vive en un servidor y la UI lo llama por HTTP, sin cambiar sus pantallas.
  - **Login real:** una sesión por usuario con el OAuth de Belo, en lugar de un archivo local.
  - **Base de datos:** propuestas, revisiones, trazas y llaves de idempotencia persistidas y auditables.
  - **Permisos de operación:** pedir `swaps:execute` y `transfers:initiate` solo cuando la persona los active, y confirmar con `belo_confirm_*` tras su aprobación en Belo.
