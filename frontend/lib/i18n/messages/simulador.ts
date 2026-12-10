// Página "Simulador de bolsa en Colombia". Solo hechos comprobados el 2026-12-10
// (ver .fabrica/trabajos/004-pagina-simulador-de-bolsa-en-c/especificacion.md).

const es = {
  simulador: {
    badge: "Gratis · sin tarjeta",
    title: "Simulador de bolsa en Colombia, gratis y con acciones de la BVC",
    intro:
      "Capital Fourge es un simulador de bolsa gratis que puedes usar desde Colombia. Practicas con dinero ficticio y precios de mercado de Yahoo Finance, con acciones de la Bolsa de Valores de Colombia (BVC) y de otros mercados en la misma cuenta.",
    ctaRegister: "Crear cuenta gratis",
    ctaDemo: "Probar la demo",
    whatTitle: "¿Qué es un simulador de bolsa?",
    whatBody: [
      "Un simulador de bolsa es una herramienta para practicar inversión sin arriesgar tu dinero. Compras y vendes acciones con dinero de práctica, y ves cómo sube o baja el valor de tu portafolio con los precios del mercado.",
      "Sirve para aprender cosas básicas antes de invertir de verdad: qué es una orden, cómo se reparte el dinero entre varias empresas y qué pasa con tu portafolio cuando el mercado cae. Los errores que cometas aquí no te cuestan nada.",
      "En Capital Fourge empiezas con US$ 100.000 de dinero de práctica. Si se te acaba, recargas la billetera y sigues practicando.",
      "Los precios vienen de Yahoo Finance y son precios de mercado. Lo único que no es real es el dinero: puedes probar una idea, ver cómo te va y corregir sin perder nada.",
    ],
    stocksTitle: "Acciones colombianas que puedes practicar",
    stocksIntro: "Estas son las acciones de la BVC disponibles hoy en Capital Fourge:",
    stocks: [
      "Ecopetrol",
      "Grupo Cibest (antes Bancolombia)",
      "Grupo Aval (acción ordinaria)",
      "Grupo Aval (acción preferencial)",
      "ISA",
      "Banco de Bogotá",
      "Celsia",
      "ETB",
      "Cementos Argos",
    ],
    stocksCurrency:
      "Las acciones de la BVC se muestran en dólares. El precio se convierte desde pesos colombianos con la tasa del día.",
    stocksOther:
      "En la misma cuenta también puedes practicar con acciones y ETF de Estados Unidos, criptomonedas, divisas (incluido el dólar frente al peso) y materias primas.",
    stocksTip:
      "Una forma sencilla de empezar es elegir dos o tres empresas colombianas que conozcas, por ejemplo Ecopetrol o ISA, y seguir cómo cambia su precio durante unas semanas.",
    stepsTitle: "Cómo empezar en tres pasos",
    steps: [
      { title: "Crea tu cuenta", desc: "Es gratis y no te pedimos tarjeta. Al crearla recibes US$ 100.000 de dinero de práctica en tu billetera." },
      { title: "Arma un portafolio", desc: "Ponle un nombre y una estrategia, por ejemplo «Energía colombiana». Puedes tener varios portafolios en la misma cuenta para probar ideas distintas." },
      { title: "Compra tu primera acción", desc: "Busca, por ejemplo, Ecopetrol y compra a precio de mercado. Si prefieres esperar a un precio concreto, usa una orden límite." },
    ],
    stepsExtra: "Si quieres, puedes hacer público un portafolio para que aparezca en el ranking. Es opcional: si no lo haces, solo tú lo ves.",
    compareTitle: "Comparativa: opciones para practicar bolsa en Colombia",
    compareIntro:
      "Hay varias formas de practicar inversión con dinero virtual. Esta tabla las compara con criterios simples. Donde un dato no aparece en las fuentes públicas que consultamos, dice «No consta».",
    compareCaption: "Comparativa de simuladores de bolsa disponibles en Colombia",
    compareCols: ["Opción", "Acciones de la BVC", "Otros mercados", "Disponible todo el año", "Dinero virtual", "Coste"],
    compareRows: [
      ["Capital Fourge", "Sí", "Acciones y ETF de EE. UU., cripto, divisas y materias primas", "Sí", "US$ 100.000 para empezar; la billetera se recarga", "Gratis"],
      ["Bolsa Millonaria (BVC y Trii)", "Sí, acciones reales", "No consta", "No: es un concurso por ediciones con fecha", "100 millones de pesos virtuales", "No consta"],
      ["Cuentas demo de brokers (por ejemplo, eToro)", "No consta", "CFD, divisas, índices y cripto", "No consta", "US$ 100.000 virtuales", "No consta"],
      ["Simuladores de otros países (por ejemplo, La Bolsa Virtual)", "No: acciones de España (IBEX 35)", "No consta", "No consta", "No consta", "Gratis"],
    ],
    compareNotes: [
      "Bolsa Millonaria es un concurso de la BVC y Trii con ligas y retos. Si te gusta competir en fechas concretas, puede servirte.",
      "Las cuentas demo de brokers sirven para conocer la plataforma de ese broker. En el caso de eToro, la entidad está regulada en Seychelles, no por la Superintendencia Financiera de Colombia.",
      "Los simuladores de otros países, como La Bolsa Virtual, son gratis y en español, pero usan acciones de España.",
    ],
    compareSource: "Fuentes públicas consultadas el 10 de diciembre de 2026.",
    faqTitle: "Preguntas frecuentes",
    faq: [
      { q: "¿El simulador de bolsa es gratis?", a: "Sí. Crear la cuenta en Capital Fourge es gratis y no te pedimos tarjeta." },
      { q: "¿Con cuánto dinero empiezo?", a: "Empiezas con US$ 100.000 de dinero de práctica. Si se te acaba, puedes recargar la billetera." },
      {
        q: "¿En qué moneda veo las acciones colombianas?",
        a: "En dólares. Los precios de la BVC se convierten desde pesos colombianos con la tasa del día.",
      },
      { q: "¿De dónde salen los precios?", a: "Son precios de mercado de Yahoo Finance. Lo único ficticio es el dinero con el que compras." },
      { q: "¿Qué órdenes puedo usar?", a: "Puedes comprar a precio de mercado o poner órdenes límite." },
      {
        q: "¿Puedo ganar o perder dinero real?",
        a: "No. Todo el dinero del simulador es ficticio, así que no ganas ni pierdes dinero real.",
      },
    ],
    ctaTitle: "Empieza a practicar con acciones colombianas",
    ctaBody: "Crea tu cuenta gratis y haz tu primera compra con dinero de práctica.",
    disclaimer:
      "Capital Fourge es un simulador educativo con dinero ficticio. No es asesoría de inversión ni una entidad vigilada por la Superintendencia Financiera de Colombia. Los resultados simulados no garantizan resultados reales.",
    breadcrumbHome: "Inicio",
    breadcrumbPage: "Simulador de bolsa en Colombia",
  },
};

const en: typeof es = {
  simulador: {
    badge: "Free · no card",
    title: "Free stock market simulator in Colombia, with BVC stocks",
    intro:
      "Capital Fourge is a free stock market simulator you can use from Colombia. You practice with play money and market prices from Yahoo Finance, with stocks from the Colombian Stock Exchange (BVC) and other markets in the same account.",
    ctaRegister: "Create a free account",
    ctaDemo: "Try the demo",
    whatTitle: "What is a stock market simulator?",
    whatBody: [
      "A stock market simulator is a tool to practice investing without risking your money. You buy and sell stocks with practice money and see how your portfolio's value moves with market prices.",
      "It helps you learn the basics before investing for real: what an order is, how to split money across several companies and what happens to your portfolio when the market falls. Mistakes you make here cost you nothing.",
      "On Capital Fourge you start with US$ 100,000 in practice money. If you run out, you top up the wallet and keep practicing.",
      "Prices come from Yahoo Finance and are market prices. The only thing that isn't real is the money: you can test an idea, see how it goes and adjust without losing anything.",
    ],
    stocksTitle: "Colombian stocks you can practice with",
    stocksIntro: "These are the BVC stocks available today on Capital Fourge:",
    stocks: [
      "Ecopetrol",
      "Grupo Cibest (formerly Bancolombia)",
      "Grupo Aval (common share)",
      "Grupo Aval (preferred share)",
      "ISA",
      "Banco de Bogotá",
      "Celsia",
      "ETB",
      "Cementos Argos",
    ],
    stocksCurrency: "BVC stocks are shown in US dollars. The price is converted from Colombian pesos at the day's exchange rate.",
    stocksOther:
      "In the same account you can also practice with US stocks and ETFs, crypto, forex (including the dollar against the peso) and commodities.",
    stocksTip:
      "A simple way to start is to pick two or three Colombian companies you know, such as Ecopetrol or ISA, and follow how their price changes over a few weeks.",
    stepsTitle: "How to start in three steps",
    steps: [
      { title: "Create your account", desc: "It's free and we don't ask for a card. When you sign up you get US$ 100,000 in practice money in your wallet." },
      { title: "Build a portfolio", desc: "Give it a name and a strategy, for example “Colombian energy”. You can have several portfolios in the same account to test different ideas." },
      { title: "Buy your first stock", desc: "Look up Ecopetrol, for example, and buy at market price. If you'd rather wait for a specific price, use a limit order." },
    ],
    stepsExtra: "If you want, you can make a portfolio public so it shows up on the leaderboard. It's optional: if you don't, only you can see it.",
    compareTitle: "Comparison: ways to practice trading in Colombia",
    compareIntro:
      "There are several ways to practice investing with virtual money. This table compares them on simple criteria. Where a fact doesn't appear in the public sources we checked, it says “Not stated”.",
    compareCaption: "Comparison of stock market simulators available in Colombia",
    compareCols: ["Option", "BVC stocks", "Other markets", "Available all year", "Virtual money", "Cost"],
    compareRows: [
      ["Capital Fourge", "Yes", "US stocks and ETFs, crypto, forex and commodities", "Yes", "US$ 100,000 to start; the wallet can be topped up", "Free"],
      ["Bolsa Millonaria (BVC and Trii)", "Yes, real stocks", "Not stated", "No: a contest run in dated editions", "100 million virtual pesos", "Not stated"],
      ["Broker demo accounts (e.g. eToro)", "Not stated", "CFDs, forex, indices and crypto", "Not stated", "US$ 100,000 virtual", "Not stated"],
      ["Simulators from other countries (e.g. La Bolsa Virtual)", "No: Spanish stocks (IBEX 35)", "Not stated", "Not stated", "Not stated", "Free"],
    ],
    compareNotes: [
      "Bolsa Millonaria is a contest by the BVC and Trii with leagues and challenges. If you like competing on set dates, it may suit you.",
      "Broker demo accounts help you get to know that broker's platform. In eToro's case, the entity is regulated in Seychelles, not by Colombia's Financial Superintendence.",
      "Simulators from other countries, such as La Bolsa Virtual, are free and in Spanish, but use Spanish stocks.",
    ],
    compareSource: "Public sources checked on December 10, 2026.",
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Is the stock market simulator free?", a: "Yes. Creating an account on Capital Fourge is free and we don't ask for a card." },
      { q: "How much money do I start with?", a: "You start with US$ 100,000 in practice money. If you run out, you can top up the wallet." },
      { q: "In what currency do I see Colombian stocks?", a: "In US dollars. BVC prices are converted from Colombian pesos at the day's exchange rate." },
      { q: "Where do the prices come from?", a: "They are market prices from Yahoo Finance. The only fictional part is the money you buy with." },
      { q: "What orders can I use?", a: "You can buy at market price or place limit orders." },
      { q: "Can I win or lose real money?", a: "No. All the money in the simulator is fictional, so you don't win or lose real money." },
    ],
    ctaTitle: "Start practicing with Colombian stocks",
    ctaBody: "Create your free account and make your first purchase with practice money.",
    disclaimer:
      "Capital Fourge is an educational simulator with fictional money. It is not investment advice nor an entity supervised by Colombia's Financial Superintendence. Simulated results do not guarantee real results.",
    breadcrumbHome: "Home",
    breadcrumbPage: "Stock market simulator in Colombia",
  },
};

export const simulador = { es, en };
