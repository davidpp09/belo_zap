import { ArrowUpRight, ChevronDown } from "lucide-react";

type Dato = {
  cifra: string;
  texto: string;
  fuente: string;
  enlace?: string;
};

// Cifras verificadas contra su fuente original (29 nov 2026). Sin rendimientos ni predicciones del tipo de cambio.
const datos: Dato[] = [
  {
    cifra: "US$2.800 M → ~US$34 M",
    texto: "Belo recibe US$2.800 millones en depósitos, y se quedan unos US$34 millones.",
    fuente: "Datos compartidos por Belo en el Hackathon 30X, 2026",
  },
  {
    cifra: "+155 %",
    texto: "crecieron las estafas por ingeniería social en la banca digital de Latinoamérica.",
    fuente: "BioCatch, 2026 Digital Banking Fraud Trends in Latin America (36 instituciones)",
    enlace: "https://www.biocatch.com/report-2026-digital-banking-fraud-trends-in-latin-america",
  },
  {
    cifra: "19 %",
    texto: "de las personas acepta darle a una IA autonomía limitada en tareas financieras de bajo riesgo.",
    fuente: "Mastercard, Payments Navigator: Agentic AI Edition, octubre de 2026 (27 mercados)",
    enlace: "https://mbi.mastercardservices.com/industry-insights/market-trends/mastercard-payments-navigator-agentic-ai-edition",
  },
  {
    cifra: "+53 % · +49 % · +25 %",
    texto: "creció en 2025 la contratación internacional en México, Colombia y Argentina.",
    fuente: "Deel, reporte de contratación en Latinoamérica 2026 (más de 1 millón de contratos)",
    enlace: "https://www.deel.com/es/blog/reporte-sobre-la-contratacion-en-latinoamerica/",
  },
  {
    cifra: "+15 M",
    texto: "de personas trabajan como freelance en Latinoamérica.",
    fuente: "Estimaciones del BID citadas por Inversor Latam, agosto de 2026",
    enlace: "https://inversorlatam.com/latinoamerica-cuenta-con-mas-de-15-millones-de-trabajadores-freelance/",
  },
  {
    cifra: "57 %",
    texto: "de los trabajadores independientes aceptaría cobrar en stablecoins si las plataformas lo ofrecieran.",
    fuente: "Stripe, agosto de 2026 (más de 2.300 personas en 20 países)",
    enlace: "https://stripe.com/blog/why-global-workers-are-driving-demand-for-stablecoin-payouts",
  },
  {
    cifra: "US$593.800 M",
    texto: "en actividad cripto en Latinoamérica entre julio de 2025 y junio de 2026; las stablecoins fueron el 32 % del valor transfronterizo.",
    fuente: "Chainalysis, septiembre de 2026",
    enlace: "https://www.chainalysis.com/blog/latin-america-crypto-adoption-2026/",
  },
  {
    cifra: "~40 %",
    texto: "de las compras cripto en la región fueron en dólares digitales (USDT, USDC) en 2025.",
    fuente: "Bitso, Crypto Landscape in Latin America 2025, vía Bitcoin.com News, mayo de 2026",
    enlace: "https://news.bitcoin.com/bitso-stablecoins-hit-40-of-latam-crypto-buys/",
  },
];

export function Fundamentos() {
  return (
    <section aria-labelledby="fundamentos-titulo" className="relative border-t border-borde">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-16 md:px-10">
        <div className="flex max-w-[44rem] flex-col gap-2">
          <h2 id="fundamentos-titulo" className="text-xl font-bold tracking-tight text-texto">
            Fundamentos
          </h2>
          <p className="text-base leading-relaxed text-texto-suave">
            Las cifras que respaldan el problema y la solución, cada una con su fuente.
          </p>
        </div>

        <details className="group">
          <summary className="inline-flex h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-full border border-borde px-5 text-sm font-medium text-texto-suave transition-colors hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-menta [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Ver las cifras que fundamentan el proyecto</span>
            <span className="hidden group-open:inline">Ocultar las cifras</span>
            <ChevronDown size={16} strokeWidth={2} aria-hidden className="transition-transform group-open:rotate-180" />
          </summary>

        <ul className="mt-10 grid grid-cols-1 gap-x-10 gap-y-10 border-t border-borde pt-10 sm:grid-cols-2">
          {datos.map(({ cifra, texto, fuente, enlace }) => (
            <li key={cifra} className="flex min-w-0 flex-col gap-2">
              <p className="text-2xl leading-tight font-bold tracking-tight text-menta tabular-nums md:text-3xl">{cifra}</p>
              <p className="text-base leading-relaxed text-texto">{texto}</p>
              {enlace ? (
                <a
                  href={enlace}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-start gap-1 text-sm leading-relaxed text-texto-suave underline decoration-borde underline-offset-4 hover:text-texto"
                >
                  {fuente}
                  <ArrowUpRight size={14} strokeWidth={2} aria-hidden className="mt-1 shrink-0" />
                </a>
              ) : (
                <p className="text-sm leading-relaxed text-texto-suave">{fuente}</p>
              )}
            </li>
          ))}
        </ul>
        </details>
      </div>

      <footer className="border-t border-borde">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-1 px-5 py-8 text-sm text-texto-suave md:flex-row md:justify-between md:px-10">
          <p>Belo Zap, del equipo Daluss: David y Samuel.</p>
          <p>Demo con datos 100 % simulados. La plata real nunca se mueve.</p>
        </div>
      </footer>
    </section>
  );
}
