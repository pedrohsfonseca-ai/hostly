import { Eyebrow, SectionHeading } from "../ui";

/**
 * TEMPORÁRIO — três direções para a dobra "Resultados".
 * Escolhida uma, vira Results.tsx e este arquivo sai.
 */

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

const pct = (m: Metric) => Math.round((m.beforeN / m.afterN) * 100);

function VariantTag({ n, nome }: { n: string; nome: string }) {
  return (
    <div className="v-variant-tag">
      <span>Versão {n}</span>
      {nome}
    </div>
  );
}

const NOTA =
  "Simulações baseadas em dados de mercado AirDNA/Airbtics 2026 para João Pessoa. Resultados individuais variam.";

function Shell({
  tag,
  children,
  bg = "#F5EEE7",
}: {
  tag: React.ReactNode;
  children: React.ReactNode;
  bg?: string;
}) {
  return (
    <section className="v-section" style={{ background: bg }}>
      <div className="v-container">
        {tag}
        <Eyebrow>Resultados</Eyebrow>
        <SectionHeading style={{ maxWidth: 460, marginTop: 16 }}>
          Antes e depois.
          <br />
          <em>Dados reais.</em>
        </SectionHeading>
        {children}
        <p className="v-res-nota">{NOTA}</p>
      </div>
    </section>
  );
}

/* ══ A — Trilhos comparativos (dumbbell) ══ */
export function ResultsA() {
  return (
    <Shell tag={<VariantTag n="A" nome="Trilhos comparativos" />}>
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

            <div className="v-dumb-legend">
              <span className="v-dumb-key v-dumb-key--antes">Antes</span>
              <span className="v-dumb-key v-dumb-key--depois">Com a Valora</span>
            </div>

            {c.metrics.map((m) => (
              <div key={m.label} className="v-dumb-row">
                <span className="v-dumb-label">{m.label}</span>
                <div className="v-dumb-track">
                  <span
                    className="v-dumb-line"
                    style={{ left: `${pct(m)}%`, right: "0%" }}
                  />
                  <span className="v-dumb-dot v-dumb-dot--antes" style={{ left: `${pct(m)}%` }} />
                  <span className="v-dumb-dot v-dumb-dot--depois" style={{ left: "100%" }} />
                </div>
                <div className="v-dumb-vals">
                  <span className="v-dumb-antes">{m.before}</span>
                  <span className="v-dumb-depois">{m.after}</span>
                </div>
              </div>
            ))}
          </article>
        ))}
      </div>
    </Shell>
  );
}

/* ══ B — Barras de extensão ══ */
export function ResultsB() {
  return (
    <Shell tag={<VariantTag n="B" nome="Barras de extensão" />} bg="#FAF6F1">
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
    </Shell>
  );
}

/* ══ C — Factsheet editorial ══ */
export function ResultsC() {
  return (
    <Shell tag={<VariantTag n="C" nome="Factsheet editorial" />}>
      <div className="v-fs" data-reveal data-reveal-stagger>
        <div className="v-fs-head" aria-hidden>
          <span>Imóvel</span>
          <span>Receita anual</span>
          <span>RevPAR</span>
          <span>Ocupação</span>
          <span />
        </div>

        {cases.map((c) => (
          <div key={c.bairro} className="v-fs-row">
            <div className="v-fs-imovel">
              <span className="v-fs-tipo">{c.tipo}</span>
              <span className="v-fs-bairro">{c.bairro}</span>
            </div>

            {c.metrics.map((m) => (
              <div key={m.label} className="v-fs-cell">
                <span className="v-fs-cell-label">{m.label}</span>
                <span className="v-fs-antes">{m.before}</span>
                <span className="v-fs-seta" aria-hidden>→</span>
                <span className="v-fs-depois">{m.after}</span>
              </div>
            ))}

            <span className="v-res-chip">{c.uplift}</span>
          </div>
        ))}
      </div>
    </Shell>
  );
}
