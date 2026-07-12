import { Search, Settings, Activity } from "lucide-react";
import { Eyebrow, GoldLine, SectionHeading } from "../ui";

const steps = [
  {
    num: "01",
    title: "Diagnóstico",
    desc: "Visitamos o imóvel, avaliamos o potencial e apresentamos uma projeção de receita baseada em dados reais do mercado de JPA — sem custo, sem compromisso.",
    Icon: Search,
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
    Icon: Settings,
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
    Icon: Activity,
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
    <section id="how" className="v-section" style={{ background: "#FAF6F1" }}>
      <div className="v-container">
        <Eyebrow>Como funciona</Eyebrow>
        <GoldLine />
        <SectionHeading style={{ maxWidth: 560 }}>
          Do diagnóstico à receita otimizada, em 3 etapas.
        </SectionHeading>

        <div className="v-grid-3" style={{ marginTop: 64 }}>
          {steps.map(({ num, title, desc, Icon, items }) => (
            <div
              key={num}
              className="v-card"
              style={{ padding: "44px 36px", position: "relative", overflow: "hidden" }}
            >
              <span
                aria-hidden
                className="v-serif v-ghost-num"
                style={{ top: "auto", bottom: -8, right: 12, fontSize: "6rem" }}
              >
                {num}
              </span>

              <div className="v-icon-box" style={{ marginBottom: 20 }}>
                <Icon size={22} strokeWidth={1.5} />
              </div>

              <Eyebrow>Etapa {num}</Eyebrow>

              <h3
                className="v-serif"
                style={{
                  fontSize: "1.7rem",
                  fontWeight: 500,
                  color: "#2B1D15",
                  margin: "8px 0 4px",
                }}
              >
                {title}
              </h3>

              <div style={{ width: 28, height: 1, background: "#B8794E", margin: "16px 0" }} />

              <p style={{ fontSize: 13, color: "#5F4B3D", lineHeight: 1.75, marginBottom: 20 }}>
                {desc}
              </p>

              <ul className="v-step-list">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
