import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Eyebrow, Sparkline } from "../ui";
import { WHATSAPP_URL } from "../data";

export default function Hero() {
  return (
    <section id="hero" className="v-hero v-texture">
      <div className="v-container">
        <div className="v-hero-grid">
          <div className="v-hero-copy">
            <Eyebrow>Gestão especializada em João Pessoa / PB</Eyebrow>

            <h1 className="v-serif v-h1">
              Seu imóvel pode <em>render</em> muito mais do que rende hoje.
            </h1>

            <p className="v-body" style={{ maxWidth: 420 }}>
              Na Valora, transformamos cada propriedade em um ativo de alta
              performance. Mais rentabilidade para você, mais experiência
              para o seu hóspede.
            </p>

            <div className="v-hero-ctas">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="v-btn v-btn--primary"
              >
                Fale com um especialista
                <ArrowRight size={14} strokeWidth={1.5} />
              </a>
            </div>

            <p className="v-hero-note">
              Diagnóstico gratuito · Sem compromisso
            </p>
          </div>

          <div className="v-hero-media-wrap">
            <div className="v-hero-media">
              <Image
                src="https://images.unsplash.com/photo-1600210492493-0946911123ea?auto=format&fit=crop&w=1400&q=85"
                alt="Interior de apartamento de alto padrão gerido pela Valora"
                fill
                className="v-img"
                sizes="(max-width: 900px) 100vw, 55vw"
                priority
              />
            </div>

            <div className="v-float-card">
              <p className="v-float-label">
                Performance média
                <br />
                dos imóveis geridos
              </p>
              <div className="v-serif v-float-num">+26%</div>
              <p className="v-float-sub">de retorno vs média da região</p>
              <div className="v-float-spark">
                <Sparkline />
              </div>
            </div>
          </div>

          <a href="#numeros" className="v-scroll-cue">
            <span className="v-scroll-cue-line" aria-hidden />
            Role para ver os números
          </a>
        </div>
      </div>
    </section>
  );
}
