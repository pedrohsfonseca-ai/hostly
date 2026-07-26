import { Eyebrow, GoldLine, SectionHeading } from "../ui";

/**
 * TEMPORÁRIO — duas versões do gráfico de receita, no layout reestruturado.
 * Escolhida uma, ela vira Problem.tsx e este arquivo sai.
 */

const problems = [
  {
    num: "01",
    title: "Precificação estática = perda estrutural de receita",
    text: "Em João Pessoa, a diferença entre o Réveillon e maio é de 8×. Uma diária fixa desperdiça o pico — e não salva o vale. O resultado: RevPAR até 50% abaixo do potencial.",
  },
  {
    num: "02",
    title: "Imóvel sem identidade = avaliação medíocre = ADR baixo, para sempre",
    text: "Fotos amadoras, amenidades genéricas e listing padrão resultam em avaliações 4.2–4.5. A diferença de 0,1 no rating impacta em média +R$ 15/noite no ADR. Acumula.",
  },
  {
    num: "03",
    title: "Sem visibilidade real — só o repasse no final do mês",
    text: "A maioria dos proprietários não sabe qual foi sua ocupação, seu ADR vs mercado ou quantas noites ficaram vazias. Você não pode otimizar o que não mede.",
  },
];

function VariantTag({ n, nome }: { n: string; nome: string }) {
  return (
    <div className="v-variant-tag">
      <span>Versão {n}</span>
      {nome}
    </div>
  );
}

function ProblemList() {
  return (
    <ol className="v-prob-list" data-reveal data-reveal-stagger>
      {problems.map((p) => (
        <li key={p.num} className="v-prob-item">
          <span className="v-serif v-prob-num" aria-hidden>
            {p.num}
          </span>
          <div>
            <h3 className="v-prob-title">{p.title}</h3>
            <p className="v-prob-text">{p.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ══ Gráfico A — foco no gap ══ */
const bars = [
  { label: "Gestão estática", val: "R$ 6.800", pct: 50.7, tone: "base" },
  { label: "Sazonal manual", val: "R$ 10.400", pct: 77.6, tone: "mid" },
  { label: "Com a Valora", val: "R$ 13.400", pct: 100, tone: "top" },
];

function ChartA() {
  return (
    <div className="v-chart" data-reveal>
      <p className="v-chart-title">Receita mensal — apto 2Q, Jardim Oceania</p>

      <div className="v-gap-chart">
        {/* linha de base marcando o patamar da gestão estática */}
        <div className="v-gap-baseline" style={{ left: "50.7%" }} aria-hidden>
          <span>base</span>
        </div>

        {bars.map((b) => (
          <div key={b.label} className="v-gap-row">
            <span className="v-gap-label">{b.label}</span>
            <div className="v-gap-track">
              <div
                className={`v-gap-bar v-gap-bar--${b.tone}`}
                style={{ width: `${b.pct}%` }}
              />
            </div>
            <span className="v-gap-val">{b.val}</span>
          </div>
        ))}
      </div>

      <div className="v-gap-delta">
        <div>
          <p className="v-gap-delta-num">+R$ 6.600</p>
          <p className="v-gap-delta-label">por mês vs gestão estática</p>
        </div>
        <div className="v-gap-delta-year">
          <p className="v-gap-delta-num v-gap-delta-num--sm">R$ 79.200</p>
          <p className="v-gap-delta-label">ao ano</p>
        </div>
      </div>

      <p className="v-chart-note">
        Médias anuais baseadas em dados AirDNA/Airbtics 2026.
      </p>
    </div>
  );
}

/* ══ Gráfico B — curva de 12 meses ══ */
const meses = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

const ESTATICA =
  "M8,118 L50,121 L92,128 L134,131 L177,134 L219,133 L261,120 L303,130 L345,131 L388,128 L430,125 L472,115";
const VALORA =
  "M8,65 L50,78 L92,105 L134,113 L177,118 L219,115 L261,75 L303,110 L345,113 L388,103 L430,95 L472,30";
const AREA =
  "M8,65 L50,78 L92,105 L134,113 L177,118 L219,115 L261,75 L303,110 L345,113 L388,103 L430,95 L472,30 " +
  "L472,115 L430,125 L388,128 L345,131 L303,130 L261,120 L219,133 L177,134 L134,131 L92,128 L50,121 L8,118 Z";

function ChartB() {
  return (
    <div className="v-chart" data-reveal>
      <p className="v-chart-title">Receita mês a mês — apto 2Q, Jardim Oceania</p>

      <div className="v-curve-legend">
        <span className="v-curve-key v-curve-key--valora">Com a Valora</span>
        <span className="v-curve-key v-curve-key--base">Gestão estática</span>
      </div>

      <svg viewBox="0 0 480 178" className="v-curve" role="img" aria-label="Receita mensal comparada">
        {[40, 75, 110, 145].map((y) => (
          <line key={y} x1="8" y1={y} x2="472" y2={y} className="v-curve-grid" />
        ))}

        <path d={AREA} className="v-curve-area" />
        <path d={ESTATICA} className="v-curve-line v-curve-line--base" />
        <path d={VALORA} className="v-curve-line v-curve-line--valora" />

        {/* pico de Réveillon */}
        <circle cx="472" cy="30" r="4" className="v-curve-dot" />
        <line x1="472" y1="30" x2="472" y2="115" className="v-curve-marker" />
      </svg>

      <div className="v-curve-months" aria-hidden>
        {meses.map((m, i) => (
          <span key={i}>{m}</span>
        ))}
      </div>

      <div className="v-curve-peak">
        <span className="v-curve-peak-num">R$ 26k</span>
        <span className="v-curve-peak-label">
          pico de Réveillon com precificação dinâmica — contra R$ 9k na
          gestão estática
        </span>
      </div>

      <p className="v-chart-note">
        Curva ilustrativa de sazonalidade; médias anuais baseadas em dados
        AirDNA/Airbtics 2026.
      </p>
    </div>
  );
}

/* ══ Seção completa, uma por variante ══ */
function ProblemShell({
  tag,
  chart,
}: {
  tag: React.ReactNode;
  chart: React.ReactNode;
}) {
  return (
    <section className="v-section v-texture v-texture--soft" style={{ background: "#FAF6F1" }}>
      <div className="v-container">
        {tag}
        <Eyebrow>O que você está deixando na mesa</Eyebrow>
        <GoldLine />
        <SectionHeading style={{ maxWidth: 720 }}>
          Imóveis de temporada sem gestão profissional perdem dinheiro todo mês.
        </SectionHeading>

        <div className="v-prob-grid">
          <ProblemList />
          {chart}
        </div>
      </div>
    </section>
  );
}

export function ProblemA() {
  return (
    <ProblemShell
      tag={<VariantTag n="A" nome="Foco no gap" />}
      chart={<ChartA />}
    />
  );
}

export function ProblemB() {
  return (
    <ProblemShell
      tag={<VariantTag n="B" nome="Curva de 12 meses" />}
      chart={<ChartB />}
    />
  );
}
