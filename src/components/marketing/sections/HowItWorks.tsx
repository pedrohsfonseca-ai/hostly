import { Search, Settings, Activity } from "lucide-react";
import { Eyebrow, GoldLine, SectionHeading } from "../ui";

const steps = [
  {
    num: "01",
    Icon: Search,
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
    Icon: Settings,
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
    Icon: Activity,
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

        <div className="v-steps-cols" style={{ marginTop: 56 }} data-reveal data-reveal-stagger>
          {steps.map(({ num, Icon, title, desc, items }) => (
            <div key={num}>
              <div className="v-step-icon">
                <Icon size={26} strokeWidth={1.5} />
              </div>
              <div className="v-step-num">{num}</div>
              <h3 className="v-card-title" style={{ fontSize: 18 }}>
                {title}
              </h3>
              <div style={{ width: 28, height: 1, background: "#B8794E", margin: "16px 0" }} />
              <p style={{ fontSize: 14, color: "#5F4B3D", lineHeight: 1.75, marginBottom: 24 }}>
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
