import { Package, Sparkles, Award } from "lucide-react";
import { Eyebrow, GoldLine, SectionHeading } from "../ui";

const kits = [
  {
    num: "01",
    Icon: Package,
    name: "Kit de Roupa de Cama",
    desc: "Enxoval premium Valora em 100% dos imóveis — percal 300 fios, travesseiros, edredons. A experiência começa antes de o hóspede sentar.",
  },
  {
    num: "02",
    Icon: Sparkles,
    name: "Kit de Amenidades",
    desc: "Produtos de banho e cuidado selecionados, com identidade visual Valora. O detalhe que transforma uma boa estadia em uma estadia inesquecível.",
  },
  {
    num: "03",
    Icon: Award,
    name: "Kit de Boas-Vindas",
    desc: "Boas-vindas personalizadas por Valora a cada check-in. A primeira impressão que se transforma em avaliação 5 estrelas.",
  },
];

const circuit = [
  { label: "Imóvel Valora", hi: true },
  { label: "Experiência superior", hi: false },
  { label: "Avaliações 4.9+", hi: false },
  { label: "Melhor ranking Airbnb", hi: false },
  { label: "Mais reservas", hi: false },
  { label: "ADR maior", hi: false },
  { label: "Mais retorno para você", hi: true },
];

export default function Transformation() {
  return (
    <section id="transformacao" className="v-section" style={{ background: "#F5EEE7" }}>
      <div className="v-container">
        <div style={{ maxWidth: 680, marginBottom: 72 }}>
          <Eyebrow>A Valora</Eyebrow>
          <GoldLine />
          <SectionHeading>
            Não somos uma gestora. Somos uma empresa de transformação de ativos.
          </SectionHeading>
          <p className="v-body" style={{ marginTop: 16 }}>
            Cada imóvel gerenciado pela Valora recebe os três kits de
            experiência — instalados antes do primeiro check-in. É o que
            diferencia uma avaliação 4.5 de uma avaliação 4.9. E 4.9 muda o
            negócio.
          </p>
        </div>

        <div className="v-grid-3" style={{ marginBottom: 20 }}>
          {kits.map(({ num, Icon, name, desc }) => (
            <div
              key={num}
              className="v-card"
              style={{ padding: "40px 36px", position: "relative", overflow: "hidden" }}
            >
              <span aria-hidden className="v-serif v-ghost-num">{num}</span>
              <div className="v-icon-box" style={{ marginBottom: 20 }}>
                <Icon size={24} strokeWidth={1.5} />
              </div>
              <h3
                className="v-serif"
                style={{ fontSize: "1.6rem", fontWeight: 500, color: "#2B1D15", marginBottom: 10 }}
              >
                {name}
              </h3>
              <p style={{ fontSize: 14, color: "#5F4B3D", lineHeight: 1.7 }}>{desc}</p>
            </div>
          ))}
        </div>

        <div>
          <p
            style={{
              fontSize: 8,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#7A6A5D",
              marginBottom: 8,
            }}
          >
            O circuito virtuoso Valora
          </p>
          <div className="v-circuit">
            {circuit.map((step, i) => (
              <span key={step.label} style={{ display: "inline-flex", alignItems: "center" }}>
                <span className={`v-circuit-step${step.hi ? " highlight" : ""}`}>
                  {step.label}
                </span>
                {i < circuit.length - 1 && (
                  <span className="v-circuit-arrow" aria-hidden>→</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
