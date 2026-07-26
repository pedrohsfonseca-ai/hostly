import { Eyebrow, GoldLine, SectionHeading } from "../ui";

/**
 * TEMPORÁRIO — três direções para a dobra "Como funciona".
 * Escolhida uma, vira HowItWorks.tsx e este arquivo sai.
 */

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

function VariantTag({ n, nome }: { n: string; nome: string }) {
  return (
    <div className="v-variant-tag">
      <span>Versão {n}</span>
      {nome}
    </div>
  );
}

function Shell({
  tag,
  children,
  bg = "#FAF6F1",
}: {
  tag: React.ReactNode;
  children: React.ReactNode;
  bg?: string;
}) {
  return (
    <section className="v-section v-texture v-texture--soft" style={{ background: bg }}>
      <div className="v-container">
        {tag}
        <Eyebrow>Como funciona</Eyebrow>
        <GoldLine />
        <SectionHeading style={{ maxWidth: 560 }}>
          Do diagnóstico à receita otimizada, em 3 etapas.
        </SectionHeading>
        {children}
      </div>
    </section>
  );
}

/* ══ A — Linha do tempo horizontal ══ */
export function HowA() {
  return (
    <Shell tag={<VariantTag n="A" nome="Linha do tempo" />}>
      <div className="v-tl" data-reveal data-reveal-stagger>
        {steps.map((s) => (
          <div key={s.num} className="v-tl-col">
            <div className="v-tl-node">{s.num}</div>
            <h3 className="v-tl-title">{s.title}</h3>
            <p className="v-tl-desc">{s.desc}</p>
            <ul className="v-step-list">
              {s.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ══ B — Stepper editorial em linhas ══ */
export function HowB() {
  return (
    <Shell tag={<VariantTag n="B" nome="Stepper editorial" />} bg="#F5EEE7">
      <div className="v-stepper" data-reveal data-reveal-stagger>
        {steps.map((s) => (
          <div key={s.num} className="v-stepper-row">
            <div className="v-stepper-num">{s.num}</div>
            <div className="v-stepper-main">
              <h3 className="v-stepper-title">{s.title}</h3>
              <p className="v-stepper-desc">{s.desc}</p>
            </div>
            <ul className="v-step-list v-stepper-list">
              {s.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ══ C — Escada com destino em terracota ══ */
export function HowC() {
  return (
    <Shell tag={<VariantTag n="C" nome="Escada com destino" />}>
      <div className="v-stair" data-reveal data-reveal-stagger>
        {steps.map((s, i) => (
          <div
            key={s.num}
            className={`v-stair-card${i === 2 ? " v-stair-card--dest" : ""}`}
          >
            <div className="v-stair-head">
              <span className="v-stair-num">{s.num}</span>
              <span className="v-stair-rule" aria-hidden />
            </div>
            <h3 className="v-stair-title">{s.title}</h3>
            <p className="v-stair-desc">{s.desc}</p>
            <ul className="v-step-list v-stair-list">
              {s.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Shell>
  );
}
