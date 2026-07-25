import { ArrowRight } from "lucide-react";
import { WHATSAPP_URL, CITY } from "../data";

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
              Fale com um especialista e descubra como a Valora pode gerar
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
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="v-btn v-btn--primary v-btn--lg"
          >
            Fale com um especialista
            <ArrowRight size={14} strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </section>
  );
}
