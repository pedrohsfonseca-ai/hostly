import { Eyebrow, GoldLine, SectionCTA, SectionHeading } from "../ui";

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

const bars = [
  { label: "Gestão estática", val: "R$ 6.800", pct: 50.7, tone: "base" },
  { label: "Sazonal manual", val: "R$ 10.400", pct: 77.6, tone: "mid" },
  { label: "Com a Valora", val: "R$ 13.400", pct: 100, tone: "top" },
];

export default function Problem() {
  return (
    <section
      id="problema"
      className="v-section v-texture v-texture--soft"
      style={{ background: "#FAF6F1" }}
    >
      <div className="v-container">
        <Eyebrow>O que você está deixando na mesa</Eyebrow>
        <GoldLine />
        <SectionHeading style={{ maxWidth: 720 }}>
          Imóveis de temporada sem gestão profissional perdem dinheiro todo mês.
        </SectionHeading>

        <div className="v-prob-grid">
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

          <div className="v-chart" data-reveal>
            <p className="v-chart-title">
              Receita mensal — apto 2Q, Jardim Oceania
            </p>

            <div className="v-gap-chart">
              {/* espelha a grade das linhas para a marca cair exatamente
                  sobre o topo da barra de base, em qualquer breakpoint */}
              <div className="v-gap-rule" aria-hidden>
                <span />
                <div className="v-gap-rule-track">
                  <span className="v-gap-rule-line" style={{ left: "50.7%" }}>
                    base
                  </span>
                </div>
                <span />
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
                <p
                  className="v-gap-delta-num"
                  data-countup="6600"
                  data-prefix="+R$ "
                >
                  +R$ 6.600
                </p>
                <p className="v-gap-delta-label">por mês vs gestão estática</p>
              </div>
              <div className="v-gap-delta-year">
                <p
                  className="v-gap-delta-num v-gap-delta-num--sm"
                  data-countup="79200"
                  data-prefix="R$ "
                >
                  R$ 79.200
                </p>
                <p className="v-gap-delta-label">ao ano</p>
              </div>
            </div>

            <p className="v-chart-note">
              Médias anuais baseadas em dados AirDNA/Airbtics 2026.
            </p>
          </div>
        </div>

        <SectionCTA variant="link">
          Descubra quanto o seu imóvel pode render
        </SectionCTA>
      </div>
    </section>
  );
}
