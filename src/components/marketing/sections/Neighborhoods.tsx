import { Eyebrow, GoldLine, SectionHeading } from "../ui";

const neighborhoods = [
  {
    name: "Jardim Oceania",
    adr: "ADR R$ 290–360",
    occ: "Ocup. 55–62%",
    tag: "Frente-mar · Prédios novos\nMaior upside de ADR",
    featured: true,
  },
  {
    name: "Cabo Branco",
    adr: "ADR R$ 280–340",
    occ: "Ocup. 60–65%",
    tag: "Tradicional premium · Farol\nVista oriental",
    featured: false,
  },
  {
    name: "Tambaú",
    adr: "ADR R$ 240–290",
    occ: "Ocup. 58–63%",
    tag: "Coração turístico\nAlta demanda constante",
    featured: false,
  },
  {
    name: "Manaíra",
    adr: "ADR R$ 230–280",
    occ: "Ocup. 60–66%",
    tag: "Mix lazer + corporativo\nMelhor RevPAR ajustado ao risco",
    featured: false,
  },
  {
    name: "Bessa",
    adr: "ADR R$ 180–230",
    occ: "Ocup. 50–58%",
    tag: "Residencial · Famílias\nCasas grandes — maior delta absoluto",
    featured: false,
  },
];

export default function Neighborhoods() {
  return (
    <section id="neighborhoods" className="v-section" style={{ background: "#FAF6F1" }}>
      <div className="v-container">
        <div style={{ maxWidth: 520, marginBottom: 64 }}>
          <Eyebrow>Onde atuamos</Eyebrow>
          <GoldLine />
          <SectionHeading>
            João Pessoa — dos bairros com maior ADR aos de melhor RevPAR ajustado.
          </SectionHeading>
        </div>

        <div className="v-cols-5">
          {neighborhoods.map((nb) => (
            <div
              key={nb.name}
              className={`v-nb-card${nb.featured ? " v-nb-card--featured" : ""}`}
            >
              <h3
                className="v-serif"
                style={{ fontSize: "1.15rem", fontWeight: 500, color: "#2B1D15", marginBottom: 8 }}
              >
                {nb.name}
              </h3>
              <p style={{ color: "#B8794E", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                {nb.adr}
              </p>
              <p style={{ color: "#5F4B3D", fontSize: 11, marginBottom: 8 }}>{nb.occ}</p>
              <p
                style={{
                  fontSize: 10,
                  color: "#7A6A5D",
                  lineHeight: 1.6,
                  whiteSpace: "pre-line",
                }}
              >
                {nb.tag}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
