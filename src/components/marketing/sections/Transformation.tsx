import Image from "next/image";
import { SectionHeading } from "../ui";

// TODO: substituir por fotos reais dos kits Valora quando disponíveis
const kits = [
  {
    name: "Kit de Roupa de Cama",
    desc: "Enxoval premium Valora em 100% dos imóveis — percal 300 fios, travesseiros, edredons. A experiência começa antes de o hóspede sentar.",
    img: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80",
    alt: "Cama de hotel com enxoval branco premium",
  },
  {
    name: "Kit de Amenidades",
    desc: "Produtos de banho e cuidado selecionados, com identidade visual Valora. O detalhe que transforma uma boa estadia em uma estadia inesquecível.",
    img: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
    alt: "Amenidades de banho em frascos minimalistas",
  },
  {
    name: "Kit de Boas-Vindas",
    desc: "Boas-vindas personalizadas por Valora a cada check-in. A primeira impressão que se transforma em avaliação 5 estrelas.",
    img: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80",
    alt: "Caixa de presente artesanal com laço",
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
        {/* Abertura editorial — sem a fórmula eyebrow/linha */}
        <div style={{ maxWidth: 720, marginBottom: 64 }}>
          <SectionHeading>
            Não somos uma gestora. Somos uma empresa de{" "}
            <em>transformação de ativos</em>.
          </SectionHeading>
          <p className="v-body" style={{ marginTop: 20, maxWidth: 560 }}>
            Cada imóvel gerenciado pela Valora recebe os três kits de
            experiência — instalados antes do primeiro check-in. É o que
            diferencia uma avaliação 4.5 de uma avaliação 4.9. E 4.9 muda o
            negócio.
          </p>
        </div>

        <div className="v-grid-3" style={{ marginBottom: 56 }}>
          {kits.map(({ name, desc, img, alt }) => (
            <div key={name} className="v-kit-card">
              <div className="v-kit-media">
                <Image
                  src={img}
                  alt={alt}
                  fill
                  className="v-img"
                  sizes="(max-width: 900px) 100vw, 33vw"
                />
              </div>
              <div className="v-kit-body">
                <h3
                  className="v-serif"
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: 500,
                    color: "#2B1D15",
                    marginBottom: 10,
                  }}
                >
                  {name}
                </h3>
                <p style={{ fontSize: 14, color: "#5F4B3D", lineHeight: 1.7 }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="v-circuit">
          {circuit.map((step, i) => (
            <span key={step.label} style={{ display: "inline-flex", alignItems: "baseline" }}>
              <span className={`v-circuit-step${step.hi ? " highlight" : ""}`}>
                {step.label}
              </span>
              {i < circuit.length - 1 && (
                <span className="v-circuit-arrow" aria-hidden>
                  →
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
