import { Eyebrow, GoldLine, SectionCTA, SectionHeading } from "../ui";

const steps = [
  {
    num: "01",
    title: "Diagnóstico",
    desc: "Visitamos o imóvel, avaliamos o potencial e apresentamos uma projeção de receita baseada em dados reais do mercado de JPA — sem custo, sem compromisso.",
    items: [
      "Vistoria presencial do imóvel",
      "Análise de comp set por bairro e tipologia",
      "Projeção de RevPAR e receita anual",
      "Diagnóstico de melhorias (capex mínimo)",
    ],
  },
  {
    num: "02",
    title: "Transformação",
    desc: "Instalamos os kits Valora, realizamos ensaio fotográfico profissional e otimizamos o listing com copywriting focado em conversão.",
    items: [
      "Instalação dos 3 kits Valora",
      "Ensaio fotográfico profissional (30+ fotos)",
      "Criação/otimização do listing Airbnb + Booking",
      "Setup PriceLabs + configuração sazonal",
    ],
  },
  {
    num: "03",
    title: "Gestão Ativa",
    desc: "Pricing dinâmico, gestão de hóspedes 24/7, manutenção proativa, relatório mensal completo. Você só recebe.",
    items: [
      "Pricing dinâmico com revisão semanal",
      "Atendimento e check-in/out de hóspedes",
      "Manutenção preventiva e reativa",
      "Relatório mensal (RevPAR, ADR, NOI)",
    ],
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how"
      className="v-section v-texture v-texture--soft"
      style={{ background: "#FAF6F1" }}
    >
      <div className="v-container">
        <Eyebrow>Como funciona</Eyebrow>
        <GoldLine />
        <SectionHeading style={{ maxWidth: 560 }}>
          Do diagnóstico à receita otimizada, em 3 etapas.
        </SectionHeading>

        <ol className="v-tl" data-reveal data-reveal-stagger>
          {steps.map((s) => (
            <li key={s.num} className="v-tl-col">
              <div className="v-tl-node" aria-hidden>
                {s.num}
              </div>
              <h3 className="v-tl-title">{s.title}</h3>
              <p className="v-tl-desc">{s.desc}</p>
              <ul className="v-step-list">
                {s.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <SectionCTA align="center">
          Começar pelo diagnóstico gratuito
        </SectionCTA>
      </div>
    </section>
  );
}
