import { Eyebrow, SectionCTA, SectionHeading } from "../ui";

type Metric = {
  label: string;
  before: string;
  after: string;
  beforeN: number;
  afterN: number;
  /**
   * Base da escala da barra. Nota usa 3,0 porque abaixo disso um anúncio
   * está praticamente fora do ar — 3–5 é a faixa que de fato importa, e
   * medir a partir do zero achataria o ganho a uma fatia invisível.
   */
  floor?: number;
};

const cases: {
  tipo: string;
  bairro: string;
  uplift: string;
  metrics: Metric[];
}[] = [
  {
    tipo: "Flat Pé na Areia",
    bairro: "Jardim Oceania",
    uplift: "+42%",
    metrics: [
      { label: "Receita anual", before: "R$ 92.300", after: "R$ 131.450", beforeN: 92300, afterN: 131450 },
      { label: "Ocupação", before: "70%", after: "91%", beforeN: 70, afterN: 91 },
      { label: "Nota média", before: "4.6", after: "4.9", beforeN: 4.6, afterN: 4.9, floor: 3 },
    ],
  },
  {
    tipo: "Studio 1 Quarto",
    bairro: "Jardim Oceania",
    uplift: "+33%",
    metrics: [
      { label: "Receita anual", before: "R$ 40.100", after: "R$ 53.300", beforeN: 40100, afterN: 53300 },
      { label: "Ocupação", before: "72%", after: "93%", beforeN: 72, afterN: 93 },
      { label: "Nota média", before: "3.3", after: "4.6", beforeN: 3.3, afterN: 4.6, floor: 3 },
    ],
  },
  {
    tipo: "Apartamento Romântico",
    bairro: "Cabo Branco",
    uplift: "+31%",
    metrics: [
      { label: "Receita anual", before: "R$ 50.700", after: "R$ 66.300", beforeN: 50700, afterN: 66300 },
      { label: "Ocupação", before: "74%", after: "90%", beforeN: 74, afterN: 90 },
      { label: "Nota média", before: "4.0", after: "4.8", beforeN: 4.0, afterN: 4.8, floor: 3 },
    ],
  },
];

/** Quanto da barra final o cenário "antes" já ocupava. */
const pct = (m: Metric) => {
  const floor = m.floor ?? 0;
  return Math.round(((m.beforeN - floor) / (m.afterN - floor)) * 100);
};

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
            <article key={c.tipo} className="v-res-card">
              <header className="v-res-head">
                <div>
                  <h3 className="v-res-tipo">{c.tipo}</h3>
                  <p className="v-res-bairro">{c.bairro}</p>
                </div>
                <span className="v-res-chip">Receita {c.uplift}</span>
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

        <SectionCTA>Simular o potencial do meu imóvel</SectionCTA>

        <p className="v-res-nota">
          Simulações baseadas em dados de mercado AirDNA/Airbtics 2026 para
          João Pessoa. Resultados individuais variam.
        </p>
      </div>
    </section>
  );
}
