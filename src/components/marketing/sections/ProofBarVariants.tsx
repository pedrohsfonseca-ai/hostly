import { PROOF_HERO, PROOF_METRICS } from "../data";

/**
 * TEMPORÁRIO — três versões da faixa de números para comparação visual.
 * Assim que uma for escolhida, ela vira ProofBar.tsx e este arquivo sai.
 */

function VariantTag({ n, nome }: { n: string; nome: string }) {
  return (
    <div className="v-variant-tag">
      <span>Versão {n}</span>
      {nome}
    </div>
  );
}

function Star() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.35l-5.81 3.05 1.11-6.47L2.6 9.35l6.5-.95z" />
    </svg>
  );
}

/* ══ Versão 1 — hierarquia com painel terracota ══ */
export function ProofBarV1() {
  return (
    <section className="v-pb-wrap">
      <div className="v-container">
        <VariantTag n="1" nome="Hierarquia com painel" />
        <p className="v-proof-title">A Valora em números</p>

        <div className="v-pb1">
          <div className="v-pb1-hero">
            <p className="v-pb1-hero-label">{PROOF_HERO.label}</p>
            <div className="v-pb1-hero-num">{PROOF_HERO.num}</div>
            <p className="v-pb1-hero-sub">{PROOF_HERO.sub}</p>
          </div>

          <div className="v-pb1-rest">
            {PROOF_METRICS.map((m) => (
              <div key={m.label} className="v-pb1-item">
                <div className="v-pb1-num">
                  {m.num}
                  {m.star && (
                    <span className="v-pb-star">
                      <Star />
                    </span>
                  )}
                </div>
                <p className="v-pb-label">{m.label}</p>
                <p className="v-pb-sub">{m.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══ Versão 2 — só hierarquia, sem painel ══ */
export function ProofBarV2() {
  return (
    <section className="v-pb-wrap v-pb-wrap--alt">
      <div className="v-container">
        <VariantTag n="2" nome="Só hierarquia" />
        <p className="v-proof-title">A Valora em números</p>

        <div className="v-pb2">
          <div className="v-pb2-hero">
            <div className="v-pb2-hero-num">{PROOF_HERO.num}</div>
            <p className="v-pb-label">{PROOF_HERO.label}</p>
            <p className="v-pb-sub">{PROOF_HERO.sub}</p>
          </div>

          {PROOF_METRICS.map((m) => (
            <div key={m.label} className="v-pb2-item">
              <div className="v-pb2-num">
                {m.num}
                {m.star && (
                  <span className="v-pb-star">
                    <Star />
                  </span>
                )}
              </div>
              <p className="v-pb-label">{m.label}</p>
              <p className="v-pb-sub">{m.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══ Versão 3 — narrativa editorial ══ */
export function ProofBarV3() {
  return (
    <section className="v-pb-wrap">
      <div className="v-container">
        <VariantTag n="3" nome="Narrativa editorial" />
        <p className="v-proof-title" style={{ textAlign: "left" }}>
          A Valora em números
        </p>

        <p className="v-pb3">
          Hoje gerimos <em className="v-serif">4+</em> imóveis em João Pessoa,
          com diária média de <em className="v-serif">R$ 380</em> — acima da
          média da cidade —, rating <em className="v-serif">4.9</em> no padrão
          Guest Favorite e receita <em className="v-serif">+26%</em> superior à
          gestão estática.
        </p>
      </div>
    </section>
  );
}
