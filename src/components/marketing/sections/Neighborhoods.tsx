import { Eyebrow, GoldLine, SectionHeading } from "../ui";

const neighborhoods = [
  {
    name: "Jardim Oceania",
    adr: "R$ 290–360",
    occ: "55–62%",
    tag: "Frente-mar · Prédios novos · Maior upside de ADR",
    featured: true,
  },
  {
    name: "Cabo Branco",
    adr: "R$ 280–340",
    occ: "60–65%",
    tag: "Tradicional premium · Farol · Vista oriental",
    featured: false,
  },
  {
    name: "Tambaú",
    adr: "R$ 240–290",
    occ: "58–63%",
    tag: "Coração turístico · Alta demanda constante",
    featured: false,
  },
  {
    name: "Manaíra",
    adr: "R$ 230–280",
    occ: "60–66%",
    tag: "Mix lazer + corporativo · Melhor RevPAR ajustado ao risco",
    featured: false,
  },
  {
    name: "Bessa",
    adr: "R$ 180–230",
    occ: "50–58%",
    tag: "Residencial · Famílias · Casas grandes, maior delta absoluto",
    featured: false,
  },
];

export default function Neighborhoods() {
  return (
    <section
      id="neighborhoods"
      className="v-section v-texture v-texture--soft"
      style={{ background: "#FAF6F1" }}
    >
      <div className="v-container">
        <div style={{ maxWidth: 560, marginBottom: 48 }}>
          <Eyebrow>Onde atuamos</Eyebrow>
          <GoldLine />
          <SectionHeading>
            João Pessoa — dos bairros com maior ADR aos de melhor RevPAR ajustado.
          </SectionHeading>
        </div>

        <div className="v-nb-table" data-reveal data-reveal-stagger>
          {neighborhoods.map((nb) => (
            <div key={nb.name} className="v-nb-row">
              <div className="v-serif v-nb-name">
                {nb.featured && <span className="v-nb-marker" aria-hidden />}
                {nb.name}
              </div>
              <div className="v-nb-metric">
                <strong>{nb.adr}</strong>
                ADR
              </div>
              <div className="v-nb-metric">
                <strong>{nb.occ}</strong>
                Ocupação
              </div>
              <div className="v-nb-tag">{nb.tag}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
