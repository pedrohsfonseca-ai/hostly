import { Building2, TrendingUp, Star, PieChart } from "lucide-react";

const metrics = [
  { num: "4+", label: "Imóveis Gerenciados", sub: "Portfolio em crescimento", Icon: Building2 },
  { num: "R$ 380", label: "ADR Médio", sub: "Acima da média João Pessoa", Icon: TrendingUp },
  { num: "4.9★", label: "Rating Médio", sub: "Padrão Guest Favorite", Icon: Star },
  { num: "+96%", label: "RevPAR vs Estático", sub: "Simulação Jd. Oceania", Icon: PieChart },
];

export default function ProofBar() {
  return (
    <section id="numeros" style={{ background: "#FFFDF9", padding: "72px 0" }}>
      <div className="v-container">
        <p className="v-proof-title">A Valora em números</p>
        <div className="v-proof-grid" data-reveal data-reveal-stagger>
          {metrics.map(({ num, label, sub, Icon }) => (
            <div key={label} className="v-proof-item">
              <div className="v-proof-icon">
                <Icon size={22} strokeWidth={1.5} />
              </div>
              <div>
                <div className="v-serif v-proof-num">{num}</div>
                <div className="v-proof-label">{label}</div>
                <div className="v-proof-sub">{sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
