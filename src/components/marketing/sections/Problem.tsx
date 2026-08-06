import { Eyebrow, GoldLine, SectionCTA, SectionHeading } from "../ui";

const problems = [
  {
    num: "01",
    title: "Preço parado em um mercado que oscila 8×",
    text: "Em João Pessoa, a diária do Réveillon vale oito vezes a de maio. Quem define um valor e deixa lá desperdiça o pico e continua vazio no vale. É a forma mais silenciosa de perder receita: nada dá errado, o imóvel só rende menos do que poderia.",
  },
  {
    num: "02",
    title: "Estadia média gera nota média",
    text: "Fotos amadoras, enxoval comum, anúncio igual ao do vizinho. O hóspede não reclama ele só avalia com uma nota 4,0 ao invés de 5,0. Aos poucos a sua nota fica em 4,3 em vez de 4,9. E é a nota que decide onde seu imóvel aparece na busca e quanto ele pode cobrar. Essa diferença de seis décimos não é vaidade: é valor de diária, todos os dias do ano.",
  },
  {
    num: "03",
    title: "Um número no fim do mês não é prestação de contas",
    text: "Você recebe o repasse. Mas não sabe quantas noites ficaram vazias, por que a diária estava naquele valor, nem o que foi feito no mês para melhorar o resultado. Sem isso não dá para saber se o número foi bom ou apenas aceitável — e não dá para cobrar melhora de ninguém.",
  },
];

const bars = [
  { label: "Gestão estática", val: "R$ 6.800", pct: 79.3, tone: "base" },
  { label: "Sazonal manual", val: "R$ 7.400", pct: 86.3, tone: "mid" },
  { label: "Com a Yield", val: "R$ 8.570", pct: 100, tone: "top" },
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
          O seu imóvel poderia te render bem mais dinheiro do que está
          rendendo agora.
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
                  <span className="v-gap-rule-line" style={{ left: "79.3%" }}>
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
                  data-countup="1770"
                  data-prefix="+R$ "
                >
                  +R$ 1.770
                </p>
                <p className="v-gap-delta-label">por mês vs gestão estática</p>
              </div>
              <div className="v-gap-delta-year">
                <p
                  className="v-gap-delta-num v-gap-delta-num--sm"
                  data-countup="21240"
                  data-prefix="R$ "
                >
                  R$ 21.240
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
