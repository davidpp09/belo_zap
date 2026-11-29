import type { ComponentProps } from "react";
import { Escenario } from "./Escenario";
import {
  PantallaAprobacion,
  PantallaConfirmada,
  PantallaEscudo,
  PantallaMeta,
  PantallaMetaCumplida,
  PantallaPedido,
  PantallaPropuesta,
} from "./pantallas";

type DatosEscenario = ComponentProps<typeof Escenario>;

// Cada cifra de estos textos es la que muestra la app con los datos simulados de Andrea.
export const escenarios: DatosEscenario[] = [
  {
    id: "reparto",
    coreografia: "salto",
    titulo: "Te pagan. Zap ya tiene el plan.",
    texto:
      "Andrea es freelancer en Colombia y cobra en dólares. Cuando entra un pago, Zap le propone cómo repartirlo, sin que tenga que pedirlo.",
    pasos: [
      {
        accion: "Entra un cobro de USD 3.000",
        zapDice: "Según tus reglas: USD 750 para impuestos, 450 de ahorro y 66,67 para tu meta. Solo convierto lo que necesitas este mes.",
        gesto: "hablando",
        pantalla: <PantallaPropuesta />,
      },
      {
        accion: "Lo aprueba con su código de Belo",
        zapDice: "Belo te manda un código por correo. Sin él, no se mueve ni un peso.",
        gesto: "feliz",
        pantalla: <PantallaAprobacion />,
      },
      {
        accion: "El 60 % se queda en Belo",
        zapDice: "¡Listo! USD 1.800 siguen en dólares en tu cuenta de Belo, para cuando los necesites.",
        gesto: "hablando",
        pantalla: <PantallaConfirmada />,
      },
    ],
  },
  {
    id: "escudo",
    coreografia: "acecho",
    alerta: true,
    titulo: "“Es urgente, mándalo ya.” Zap lo frena.",
    texto:
      "Antes de que salga un peso, el escudo mira el destino, tu límite y la prisa del mensaje. Si algo no cuadra, frena y te explica por qué.",
    pasos: [
      {
        accion: "Llega un pedido con mucha prisa",
        zapDice: "Mmm… “urgente”, “ya” y una cuenta nueva. Déjame revisarlo antes.",
        gesto: "preocupado",
        movimiento: "desconfia",
        pantalla: <PantallaPedido />,
      },
      {
        accion: "Zap lo frena y te dice por qué",
        zapDice: "Lo frené: es un destino nuevo, supera tu límite de USD 400 y trae prisa. Tu plata sigue en su lugar.",
        gesto: "preocupado",
        pantalla: <PantallaEscudo />,
      },
    ],
  },
  {
    id: "metas",
    coreografia: "elevador",
    titulo: "Un poco de cada cobro, hasta Brasil.",
    texto:
      "Andrea quiere viajar en junio. Zap mira cuánto cobra y cuánto gasta, y le propone cuánto apartar de cada cobro para llegar.",
    pasos: [
      {
        accion: "Crea su meta: USD 800 para el 30 jun 2027",
        zapDice: "Con tu ritmo de cobros, apartando USD 66,67 de cada uno, te alcanza. Es un cálculo, no una promesa.",
        gesto: "hablando",
        movimiento: "escribiendo",
        pantalla: <PantallaMeta etapa="nueva" />,
      },
      {
        accion: "Cada cobro aprobado la acerca",
        zapDice: "Primer aporte listo: ya llevas USDC 66,67. Faltan USD 733,33.",
        gesto: "feliz",
        pantalla: <PantallaMeta etapa="en_curso" />,
      },
      {
        accion: "Meta cumplida: así llegaría por Pix",
        zapDice: "¡Lo lograste! Con USDC 800 llegarían BRL 4.320 por Pix. Es una vista previa: tú decides.",
        gesto: "hablando",
        movimiento: "festejo",
        pantalla: <PantallaMetaCumplida />,
      },
    ],
  },
];
