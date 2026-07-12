import { Eyebrow, GoldLine, SectionHeading } from "../ui";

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
        <Eyebrow>Proprietários Valora</Eyebrow>
        <GoldLine />
        <SectionHeading style={{ maxWidth: 560 }}>
          Quem já entendeu que rentabilidade se constrói com método.
        </SectionHeading>

        <div className="v-grid-3" style={{ marginTop: 64 }}>
          {testimonials.map((t) => (
            <figure key={t.author} className="v-card" style={{ padding: "40px 36px", margin: 0 }}>
              <div
                aria-hidden
                className="v-serif"
                style={{
                  fontSize: "4rem",
                  color: "#DBAB87",
                  lineHeight: 0.7,
                  marginBottom: 16,
                  opacity: 0.6,
                }}
              >
                {"“"}
              </div>
              <blockquote
                className="v-serif"
                style={{
                  fontSize: "1rem",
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

          <div
            style={{
              border: "1px dashed #D8C6B7",
              borderRadius: 18,
              padding: "40px 36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#F5EEE7",
            }}
          >
            <p
              style={{
                fontSize: 10,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "#B8794E",
                textAlign: "center",
              }}
            >
              Depoimento a adicionar
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
