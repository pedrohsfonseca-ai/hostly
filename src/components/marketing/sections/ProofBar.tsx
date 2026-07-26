import { PROOF_HERO, PROOF_METRICS } from "../data";

function Star() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.35l-5.81 3.05 1.11-6.47L2.6 9.35l6.5-.95z" />
    </svg>
  );
}

export default function ProofBar() {
  return (
    <section id="numeros" className="v-pb-wrap">
      <div className="v-container">
        <p className="v-proof-title">A Valora em números</p>

        <div className="v-pb-grid" data-reveal>
          <div className="v-pb-hero">
            <p className="v-pb-hero-label">{PROOF_HERO.label}</p>
            <div className="v-pb-hero-num">{PROOF_HERO.num}</div>
            <p className="v-pb-hero-sub">{PROOF_HERO.sub}</p>
          </div>

          <div className="v-pb-rest">
            {PROOF_METRICS.map((m) => (
              <div key={m.label} className="v-pb-item">
                <div className="v-pb-num">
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
