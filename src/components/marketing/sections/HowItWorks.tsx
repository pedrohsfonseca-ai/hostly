import { Eyebrow, GoldLine, SectionCTA, SectionHeading } from "../ui";

const steps = [
  {
    num: "01",
    title: "Diagnóstico",
    desc: "Visitamos o imóvel, analisamos o desempenho de imóveis comparáveis no seu bairro e mostramos onde está o potencial não capturado. Sem custo e sem compromisso: você recebe a análise mesmo que decida não seguir.",
    items: [
      "Vistoria presencial",
      "Análise de imóveis comparáveis no bairro",
      "Leitura de potencial de ocupação e diária",
      "Lista de melhorias com custo estimado",
    ],
  },
  {
    num: "02",
    title: "Preparação",
    desc: "Instalamos os kits Yield, fazemos o ensaio fotográfico e reescrevemos o anúncio. O imóvel entra no ar já no padrão, não corrigindo depois.",
    items: [
      "Instalação dos kits Yield (Experiência premium)",
      "Ensaio fotográfico profissional",
      "Anúncio criado e otimizado no Airbnb, Booking e outras plataformas",
      "Estratégia de precificação própria implementada",
    ],
  },
  {
    num: "03",
    title: "Operação",
    desc: "Preço revisado toda semana, hóspedes atendidos em poucos dias, imóvel vistoriado a cada saída. E você acompanha tudo: painel atualizado, extrato mensal e muito mais.",
    items: [
      "Revisão semanal de preço por temporada e evento",
      "Atendimento e check-in/out dos hóspedes",
      "Vistoria a cada saída e manutenção preventiva",
      "Extrato detalhado mensal",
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
        <SectionHeading style={{ maxWidth: 620 }}>
          Do diagnóstico ao primeiro hóspede em menos de 30 dias.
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

        <SectionCTA origem="como_funciona" align="center">
          Agendar o diagnóstico do meu imóvel
        </SectionCTA>
      </div>
    </section>
  );
}
