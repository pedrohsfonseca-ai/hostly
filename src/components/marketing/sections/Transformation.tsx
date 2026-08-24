import { SectionCTA, SectionHeading } from "../ui";

const benefits = [
  {
    num: "01",
    title: "Use quando quiser",
    desc: "Bloqueie datas direto no painel, sem ligação, sem justificativa, sem pedir autorização.",
  },
  {
    num: "02",
    title: "Cuidamos do imóvel como se fosse nosso",
    desc: "Vistoria fotográfica a cada saída de hóspede, com registro do que entrou e do que saiu.",
  },
  {
    num: "03",
    title: "Gestão 100% transparente",
    desc: "Painel com ocupação, diárias e reservas atualizados. Extrato mensal linha a linha: o que entrou, o que saiu, o que sobrou.",
  },
];

export default function Transformation() {
  return (
    <section id="transformacao" className="v-section" style={{ background: "#F5EEE7" }}>
      <div className="v-container">
        {/* Abertura editorial — sem a fórmula eyebrow/linha */}
        <div style={{ maxWidth: 720, marginBottom: 48 }}>
          <SectionHeading>
            <em>Entregamos mais</em> do que rentabilidade.
          </SectionHeading>
        </div>

        <div className="v-grid-3" data-reveal data-reveal-stagger>
          {benefits.map(({ num, title, desc }) => (
            <div key={num} className="v-tr-card">
              <span className="v-tr-num" aria-hidden>
                {num}
              </span>
              <h3 className="v-card-title" style={{ marginBottom: 10 }}>
                {title}
              </h3>
              <p style={{ fontSize: 14, color: "#5F4B3D", lineHeight: 1.7 }}>{desc}</p>
            </div>
          ))}
        </div>

        <SectionCTA origem="entregamos_mais" align="center">Quero isso para o meu imóvel</SectionCTA>
      </div>
    </section>
  );
}
