import { Eyebrow, GoldLine, SectionHeading } from "../ui";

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
  { label: "Gestão estática", val: "R$ 6,8k", height: 72, active: false },
  { label: "Sazonal manual", val: "R$ 10,4k", height: 110, active: false },
  { label: "Valora", val: "R$ 13,4k", height: 155, active: true },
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
        <SectionHeading style={{ maxWidth: 680 }}>
          Imóveis de temporada sem gestão profissional perdem dinheiro todo mês.
        </SectionHeading>

        <div className="v-problem-grid" style={{ marginTop: 56 }}>
          <div data-reveal data-reveal-stagger>
            {problems.map(({ num, title, text }) => (
              <div key={title} className="v-problem-item">
                <span className="v-serif v-lead-num" aria-hidden>
                  {num}
                </span>
                <div>
                  <p className="v-problem-title">{title}</p>
                  <p className="v-problem-text">{text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="v-card" style={{ padding: 32 }} data-reveal>
            <Eyebrow>Receita mensal ilustrativa — apto 2Q Jardim Oceania</Eyebrow>
            <div className="v-bar-chart" style={{ marginTop: 28, marginBottom: 16 }}>
              {bars.map((bar) => (
                <div key={bar.label} className="v-bar-wrap">
                  <span
                    className="v-serif"
                    style={{
                      fontSize: bar.active ? 26 : 19,
                      fontWeight: 500,
                      color: bar.active ? "#B8794E" : "#5F4B3D",
                      lineHeight: 1,
                    }}
                  >
                    {bar.val}
                  </span>
                  <div className="v-bar" style={{ height: bar.height }}>
                    <div className={`v-bar-fill${bar.active ? " active" : ""}`} />
                  </div>
                  <span
                    className="v-bar-label"
                    style={bar.active ? { color: "#B8794E", fontWeight: 700 } : undefined}
                  >
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 9, color: "#7A6A5D", letterSpacing: "0.04em" }}>
              Médias anuais baseadas em dados AirDNA/Airbtics 2026.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
