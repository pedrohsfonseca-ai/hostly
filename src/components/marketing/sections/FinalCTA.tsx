import { Eyebrow, WppIcon } from "../ui";
import { WHATSAPP_URL, CITY } from "../data";

export default function FinalCTA() {
  return (
    <section
      id="final-cta"
      className="v-section v-section--overlap"
      style={{ background: "#FAF6F1" }}
    >
      <div className="v-container">
        <div className="v-cta-card">
          <Eyebrow>Vamos conversar</Eyebrow>
          <div style={{ width: 36, height: 1, background: "#B8794E" }} />
          <h2
            className="v-serif v-h2"
            style={{ maxWidth: 600, fontSize: "clamp(36px, 3.8vw, 56px)" }}
          >
            Descubra o <em>potencial real</em> do seu imóvel.
          </h2>
          <p className="v-body" style={{ maxWidth: 420 }}>
            Em 15 minutos de conversa, apresentamos uma projeção de receita
            baseada em dados reais do mercado de João Pessoa — sem custo, sem
            compromisso.
          </p>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="v-btn v-btn--primary v-btn--lg"
          >
            <WppIcon />
            Falar com a Valora no WhatsApp
          </a>
          <p style={{ fontSize: 10, color: "#7A6A5D", letterSpacing: "0.08em" }}>
            Diagnóstico gratuito · Sem compromisso · {CITY}
          </p>
        </div>
      </div>
    </section>
  );
}
