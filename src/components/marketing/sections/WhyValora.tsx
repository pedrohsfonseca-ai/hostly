import Image from "next/image";
import { TrendingUp, Package, BarChart2, Shield, Users, Cpu } from "lucide-react";
import { SectionCTA } from "../ui";

const differentials = [
  {
    Icon: TrendingUp,
    title: "Pricing Dinâmico Profissional",
    desc: "Nunca o Smart Pricing nativo do Airbnb. Algoritmo PriceLabs calibrado ao calendário paraibano — Réveillon, Carnaval, São João, MEDTROP, Maratona JPA.",
    note: "Revisão humana semanal obrigatória",
  },
  {
    Icon: Package,
    title: "Kits de Experiência Valora",
    desc: "Instalados em 100% do portfolio antes do primeiro check-in. O diferencial físico que move a avaliação de 4.5 para 4.9 — e 4.9 muda o negócio.",
    note: "Enxoval + amenidades + welcome kit",
  },
  {
    Icon: BarChart2,
    title: "Relatório Mensal Transparente",
    desc: "RevPAR, ADR, ocupação, receita bruta, NOI líquido, posição vs mercado e próximos 90 dias. Você sabe exatamente o que acontece com seu ativo.",
    note: "Comparativo de mercado incluído",
  },
  {
    Icon: Shield,
    title: "Gestão de Reputação",
    desc: "Superhost e Guest Favorite como meta operacional — não consequência. Cada avaliação gerenciada estrategicamente. Rating 4.9+ é meta de portfolio.",
    note: "+40% visibilidade no ranking Airbnb",
  },
  {
    Icon: Users,
    title: "Atendimento Dedicado",
    desc: "Um time especialista cuidando do seu imóvel como se fosse nosso. Comunicação proativa, sem sumiços e sem surpresas.",
    note: "Gestor dedicado por imóvel",
  },
  {
    Icon: Cpu,
    title: "Tecnologia e Inteligência",
    desc: "Ferramentas avançadas para decisões rápidas e precisas. Dados de mercado em tempo real para maximizar cada noite disponível.",
    note: "Painel proprietário em breve",
  },
];

export default function WhyValora() {
  return (
    <section id="porque" className="v-dark-section">
      <div style={{ position: "relative", minHeight: 600 }}>
        <Image
          src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85"
          alt="Casa de alto padrão ao entardecer, gerida pela Valora"
          fill
          className="v-img"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      <div className="v-dark-content">
        <span className="v-dark-eyebrow">Por que escolher a Valora</span>
        <div className="v-dark-line" />

        <h2 className="v-serif v-dark-title">
          Mais que gestão.
          <br />É <em>valorização</em> do seu patrimônio.
        </h2>

        <div className="v-dark-grid" data-reveal data-reveal-stagger>
          {differentials.map(({ Icon, title, desc, note }) => (
            <div key={title} className="v-dark-item">
              <div className="v-dark-item-icon">
                <Icon size={22} strokeWidth={1.5} />
              </div>
              <h4>{title}</h4>
              <p>{desc}</p>
              <span className="v-dark-item-note">→ {note}</span>
            </div>
          ))}
        </div>

        <SectionCTA variant="light">Falar com um especialista</SectionCTA>
      </div>
    </section>
  );
}
