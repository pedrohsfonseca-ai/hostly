import { CtaButton } from "../ui";
import { CITY } from "../data";

export default function FinalCTA() {
  return (
    <section
      id="final-cta"
      className="v-section v-section--overlap v-texture v-texture--soft"
      style={{ background: "#FAF6F1" }}
    >
      <div className="v-container">
        <div className="v-cta-card" data-reveal>
          <h2
            className="v-serif v-h2"
            style={{ fontSize: "clamp(28px, 2.8vw, 42px)" }}
          >
            Pronto para transformar seu imóvel em <em>patrimônio</em>?
          </h2>
          <div>
            <p className="v-body" style={{ fontSize: 14 }}>
              Fale com um especialista e descubra como a Yield pode gerar
              mais resultado para o seu imóvel.
            </p>
            <p
              style={{
                fontSize: 10,
                color: "#7A6A5D",
                letterSpacing: "0.08em",
                marginTop: 12,
              }}
            >
              Diagnóstico gratuito · Sem compromisso · {CITY}
            </p>
          </div>
          <CtaButton origem="cta_final" variant="lg">
            Fale com um especialista
          </CtaButton>
        </div>
      </div>
    </section>
  );
}
