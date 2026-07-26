import { Eyebrow, SectionCTA, SectionHeading } from "../ui";

type Metric = {
  label: string;
  before: string;
  after: string;
  beforeN: number;
  afterN: number;
};

const cases: {
  tipo: string;
  bairro: string;
  uplift: string;
  metrics: Metric[];
}[] = [
  {
    tipo: "Apartamento 2 quartos",
    bairro: "Jardim Oceania",
    uplift: "+96%",
    metrics: [
      { label: "Receita anual", before: "R$ 82.320", after: "R$ 161.286", beforeN: 82320, afterN: 161286 },
      { label: "RevPAR", before: "R$ 226", after: "R$ 442", beforeN: 226, afterN: 442 },
      { label: "Ocupação", before: "54%", after: "70%", beforeN: 54, afterN: 70 },
    ],
  },
  {
    tipo: "Studio 1 quarto",
    bairro: "Manaíra",
    uplift: "+68%",
    metrics: [
      { label: "Receita anual", before: "R$ 48.000", after: "R$ 80.615", beforeN: 48000, afterN: 80615 },
      { label: "RevPAR", before: "R$ 128", after: "R$ 215", beforeN: 128, afterN: 215 },
      { label: "Ocupação", before: "55%", after: "70%", beforeN: 55, afterN: 70 },
    ],
  },
  {
    tipo: "Casa 4 quartos com piscina",
    bairro: "Bessa",
    uplift: "+150%",
    metrics: [
      { label: "Receita anual", before: "R$ 111.200", after: "R$ 278.755", beforeN: 111200, afterN: 278755 },
      { label: "RevPAR", before: "R$ 305", after: "R$ 763", beforeN: 305, afterN: 763 },
      { label: "Ocupação", before: "38%", after: "57%", beforeN: 38, afterN: 57 },
    ],
  },
];

/** Quanto da barra final o cenário "antes" já ocupava. */
const pct = (m: Metric) => Math.round((m.beforeN / m.afterN) * 100);

export default function Results() {
  return (
    <section id="results" className="v-section" style={{ background: "#F5EEE7" }}>
      <div className="v-container">
        <Eyebrow>Resultados</Eyebrow>
        <SectionHeading style={{ maxWidth: 460, marginTop: 16 }}>
          Antes e depois.
          <br />
          <em>Dados reais.</em>
        </SectionHeading>

        <div className="v-res-grid" data-reveal data-reveal-stagger>
          {cases.map((c) => (
            <article key={c.bairro} className="v-res-card">
              <header className="v-res-head">
                <div>
                  <h3 className="v-res-tipo">{c.tipo}</h3>
                  <p className="v-res-bairro">{c.bairro}</p>
                </div>
                <span className="v-res-chip">RevPAR {c.uplift}</span>
              </header>

              {c.metrics.map((m) => (
                <div key={m.label} className="v-ext-row">
                  <div className="v-ext-top">
                    <span className="v-ext-label">{m.label}</span>
                    <span className="v-ext-after">{m.after}</span>
                  </div>
                  <div className="v-ext-track">
                    <div className="v-ext-fill" style={{ width: `${pct(m)}%` }} />
                  </div>
                  <span className="v-ext-before">antes {m.before}</span>
                </div>
              ))}
            </article>
          ))}
        </div>

        <SectionCTA variant="link">
          Simular o potencial do meu imóvel
        </SectionCTA>

        <p className="v-res-nota">
          Simulações baseadas em dados de mercado AirDNA/Airbtics 2026 para
          João Pessoa. Resultados individuais variam.
        </p>
      </div>
    </section>
  );
}
