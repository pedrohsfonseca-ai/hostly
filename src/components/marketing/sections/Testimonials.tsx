import { SectionHeading } from "../ui";

const testimonials = [
  {
    quote:
      "Tinha o mesmo imóvel há 2 anos com outra gestora. No primeiro Réveillon com a Valora fiz 3× o que faria antes. O relatório mensal mudou minha percepção sobre o que era possível.",
    author: "Ricardo M.",
    property: "Apartamento 2Q · Jardim Oceania",
  },
  {
    quote:
      "A diferença dos kits é real. Os hóspedes comentam sobre a roupa de cama e o kit de boas-vindas nas avaliações. Em 4 meses já somos Guest Favorite.",
    author: "Ana Paula L.",
    property: "Studio · Manaíra",
  },
];

export default function Testimonials() {
  return (
    <section id="depoimentos" className="v-section" style={{ background: "#FAF6F1" }}>
      <div className="v-container">
        {/* Abertura com aspas gigantes em vez da fórmula eyebrow/linha */}
        <div aria-hidden className="v-serif v-test-mark" style={{ marginBottom: 24 }}>
          {"“"}
        </div>
        <SectionHeading style={{ maxWidth: 560 }}>
          Quem já entendeu que rentabilidade se constrói com método.
        </SectionHeading>

        <div className="v-test-grid" style={{ marginTop: 48 }} data-reveal data-reveal-stagger>
          {testimonials.map((t, i) => (
            <figure
              key={t.author}
              className={`v-card${i === 1 ? " v-test-offset" : ""}`}
              style={{ padding: "40px 36px", margin: 0 }}
            >
              <blockquote
                className="v-serif"
                style={{
                  fontSize: "1.15rem",
                  fontStyle: "italic",
                  color: "#5F4B3D",
                  lineHeight: 1.7,
                  marginBottom: 24,
                }}
              >
                {t.quote}
              </blockquote>
              <div style={{ height: 1, background: "#E8D8CB", marginBottom: 16 }} />
              <figcaption>
                <p style={{ fontSize: 13, fontWeight: 600, color: "#2B1D15" }}>{t.author}</p>
                <p style={{ fontSize: 11, color: "#7A6A5D", marginTop: 3 }}>{t.property}</p>
                <p
                  aria-label="5 estrelas"
                  style={{ fontSize: 12, color: "#B8794E", marginTop: 6, letterSpacing: "0.04em" }}
                >
                  ★★★★★
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
