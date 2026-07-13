import Image from "next/image";
import { ArrowRight, Play } from "lucide-react";
import { Eyebrow, Sparkline } from "../ui";
import { WHATSAPP_URL, CITY } from "../data";

function Foliage() {
  return (
    <svg
      className="v-hero-foliage"
      viewBox="0 0 400 400"
      fill="currentColor"
      aria-hidden
    >
      <path d="M60 220 Q120 60 240 40 Q190 160 90 230 Z" />
      <path d="M140 260 Q230 140 340 150 Q280 250 160 290 Z" />
      <path d="M20 320 Q80 220 190 210 Q140 300 50 340 Z" />
    </svg>
  );
}

export default function Hero() {
  return (
    <section id="hero" className="v-hero">
      <Foliage />
      <div className="v-container">
        <div className="v-hero-grid">
          <div className="v-hero-copy">
            <Eyebrow>João Pessoa · Gestão Boutique de Short Stay</Eyebrow>

            <h1 className="v-serif v-h1">
              Seu imóvel tem mais <em>potencial</em> do que você imagina.
            </h1>

            <p className="v-body" style={{ maxWidth: 420 }}>
              Na Valora, transformamos cada propriedade em um ativo de alta
              performance — mais rentabilidade para você, mais experiência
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
              <a href="#how" className="v-btn v-btn--secondary">
                <Play size={12} strokeWidth={1.5} fill="currentColor" />
                Como funciona
              </a>
            </div>

            <p className="v-hero-note">
              Diagnóstico gratuito · Sem compromisso · {CITY}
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
              <div className="v-serif v-float-num">+96%</div>
              <p className="v-float-sub">RevPAR vs gestão estática</p>
              <Sparkline />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
