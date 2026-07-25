import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";
import { Eyebrow } from "../ui";
import {
  WHATSAPP_URL,
  HERO_IMAGE,
  HERO_IMAGE_ALT,
  HERO_SHOWCASE as sc,
} from "../data";

/** Cards em camadas sobre a foto — identificação, performance e antes/depois. */
function Showcase() {
  return (
    <>
      <div className="v-sc-stack">
        <div className="v-sc-id">
          <div className="v-sc-id-head">
            <MapPin size={13} strokeWidth={1.8} />
            <span className="v-sc-id-bairro">{sc.bairro}</span>
          </div>
          <p className="v-sc-id-line">{sc.tipologia}</p>
          <p className="v-sc-id-line">{sc.inicio}</p>
        </div>

        <div className="v-sc-perf">
          <p className="v-sc-perf-label">{sc.performanceLabel}</p>
          <div className="v-serif v-sc-perf-num">{sc.performance}</div>
          <p className="v-sc-perf-sub">{sc.performanceSub}</p>
        </div>
      </div>

      <div className="v-sc-connector" aria-hidden />

      <div className="v-sc-compare">
        <div>
          <p className="v-sc-compare-label">{sc.antesLabel}</p>
          <p className="v-serif v-sc-compare-val">
            {sc.antes}
            <span className="v-sc-compare-unit">{sc.unidade}</span>
          </p>
          <p className="v-sc-compare-metric">{sc.metrica}</p>
        </div>

        <div className="v-sc-arrow" aria-hidden>
          <ArrowRight size={14} strokeWidth={1.5} />
        </div>

        <div>
          <p className="v-sc-compare-label">{sc.depoisLabel}</p>
          <p className="v-serif v-sc-compare-val v-sc-compare-val--after">
            {sc.depois}
            <span className="v-sc-compare-unit">{sc.unidade}</span>
          </p>
          <p className="v-sc-compare-metric">{sc.metrica}</p>
        </div>

        <p className="v-sc-nota">{sc.nota}</p>
      </div>
    </>
  );
}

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
                src={HERO_IMAGE}
                alt={HERO_IMAGE_ALT}
                fill
                className="v-img"
                sizes="(max-width: 900px) 100vw, 55vw"
                priority
              />
            </div>

            <Showcase />
          </div>
        </div>
      </div>
    </section>
  );
}
