import Image from "next/image";
import Nav from "@/components/marketing/Nav";
import FAQSection from "@/components/marketing/FAQSection";
import {
  Search,
  Settings,
  Activity,
  TrendingUp,
  Package,
  BarChart2,
  Award,
  Shield,
  Eye,
  Users,
  Sparkles,
  Cpu,
  Check,
  X,
  ArrowRight,
  Building2,
  Star,
  PieChart,
  Instagram,
  Linkedin,
  MessageCircle,
} from "lucide-react";

/* ─── Shared helpers ─── */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.16em",
        textTransform: "uppercase" as const,
        color: "#B8794E",
      }}
    >
      {children}
    </span>
  );
}

function GoldLine() {
  return <div style={{ width: 44, height: 1, background: "#B8794E", margin: "18px 0 28px" }} />;
}

function SectionHeading({
  children,
  light = false,
  maxWidth,
}: {
  children: React.ReactNode;
  light?: boolean;
  maxWidth?: number;
}) {
  return (
    <h2
      className="v-serif"
      style={{
        fontSize: "clamp(40px, 4.2vw, 56px)",
        fontWeight: 500,
        lineHeight: 1.05,
        letterSpacing: "-0.03em",
        color: light ? "#F5F5F5" : "#2B1D15",
        maxWidth: maxWidth || 680,
      }}
    >
      {children}
    </h2>
  );
}

const container: React.CSSProperties = {
  maxWidth: 1280,
  margin: "0 auto",
  padding: "0 48px",
};

const sectionPad: React.CSSProperties = {
  padding: "104px 0",
};

/* ─── WhatsApp icon ─── */
function WppIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

/* ─── Sparkline SVG ─── */
function Sparkline() {
  return (
    <svg viewBox="0 0 120 36" style={{ width: "100%", height: 36 }}>
      <path
        d="M0 32 L18 26 L36 28 L54 18 L72 13 L90 7 L120 2"
        stroke="#B8794E"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

/* ─── HERO ─── */
function Hero() {
  return (
    <section
      id="hero"
      style={{ background: "#FAF6F1", paddingTop: 72, overflow: "hidden", position: "relative" }}
    >
      {/* Decorative warm glow — top-left, like the foliage shadow in the reference */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: -120,
          left: -160,
          width: 560,
          height: 560,
          background:
            "radial-gradient(ellipse at center, rgba(219,171,135,0.18) 0%, transparent 65%)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "56px 48px 104px",
          display: "grid",
          gridTemplateColumns: "1fr 1.05fr",
          gap: 72,
          alignItems: "center",
          minHeight: "calc(94vh - 72px)",
          position: "relative",
          zIndex: 1,
        }}
        className="hero-grid-responsive"
      >
        {/* Left */}
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <Eyebrow>João Pessoa · Gestão Boutique de Short Stay</Eyebrow>

          <h1
            className="v-serif"
            style={{
              fontSize: "clamp(60px, 6.6vw, 94px)",
              fontWeight: 500,
              lineHeight: 0.95,
              letterSpacing: "-0.04em",
              color: "#2B1D15",
            }}
          >
            Seu imóvel tem mais{" "}
            <em style={{ fontStyle: "italic", color: "#B8794E" }}>potencial</em>
            {" "}do que você imagina.
          </h1>

          <p
            style={{
              fontSize: 16,
              lineHeight: 1.7,
              color: "#5F4B3D",
              maxWidth: 400,
            }}
          >
            Na Valora, transformamos cada propriedade em um ativo de alta
            performance — mais rentabilidade para você, mais experiência para
            o seu hóspede.
          </p>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" as const, alignItems: "center" }}>
            <a
              href="#final-cta"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                height: 50,
                padding: "0 28px",
                borderRadius: 999,
                background: "#453021",
                color: "#F5F5F5",
                fontSize: 13,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              <WppIcon />
              Falar com a Valora
            </a>
            <a
              href="#results"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                height: 50,
                padding: "0 24px",
                borderRadius: 999,
                background: "transparent",
                color: "#453021",
                border: "1px solid #D8C6B7",
                fontSize: 13,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Ver resultados reais
              <ArrowRight size={14} strokeWidth={1.5} />
            </a>
          </div>

          <p style={{ fontSize: 11, color: "#7A6A5D", letterSpacing: "0.04em" }}>
            Diagnóstico gratuito · Sem compromisso · João Pessoa, PB
          </p>
        </div>

        {/* Right — image + floating card */}
        <div style={{ position: "relative" }}>
          <div
            style={{
              position: "relative",
              borderRadius: 6,
              overflow: "hidden",
              height: 620,
              boxShadow: "0 32px 80px rgba(69,48,33,0.14)",
            }}
          >
            <Image
              src="https://images.unsplash.com/photo-1600210492493-0946911123ea?auto=format&fit=crop&w=1400&q=85"
              alt="Imóvel premium Valora"
              fill
              className="v-img"
              sizes="(max-width: 768px) 100vw, 55vw"
              priority
            />
          </div>

          {/* Floating card */}
          <div
            style={{
              position: "absolute",
              right: -24,
              bottom: -32,
              width: 260,
              padding: "24px 28px",
              background: "rgba(255,253,249,0.94)",
              backdropFilter: "blur(12px)",
              border: "1px solid #E8D8CB",
              borderRadius: 16,
              boxShadow: "0 20px 56px rgba(69,48,33,0.12)",
            }}
          >
            <p
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "#7A6A5D",
                marginBottom: 8,
              }}
            >
              Performance média
              <br />
              dos imóveis geridos
            </p>
            <div
              className="v-serif"
              style={{
                fontSize: 52,
                fontWeight: 400,
                lineHeight: 1,
                color: "#B8794E",
                margin: "4px 0 8px",
              }}
            >
              +96%
            </div>
            <p
              style={{
                fontSize: 10,
                color: "#7A6A5D",
                letterSpacing: "0.04em",
                marginBottom: 12,
              }}
            >
              RevPAR vs gestão estática
            </p>
            <Sparkline />
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .hero-grid-responsive {
            grid-template-columns: 1fr !important;
            gap: 48px !important;
            min-height: auto !important;
          }
        }
      `}</style>
    </section>
  );
}

/* ─── MARQUEE ─── */
function MarqueeStrip() {
  const items = [
    "Jardim Oceania", "Cabo Branco", "Tambaú", "Manaíra", "Bessa",
    "Pricing Dinâmico", "Superhost", "Guest Favorite",
    "Kit de Experiência Valora", "Relatório Mensal",
    "Asset Management", "PriceLabs",
  ];

  return (
    <div
      style={{
        overflow: "hidden",
        padding: "16px 0",
        borderTop: "1px solid #E8D8CB",
        borderBottom: "1px solid #E8D8CB",
        background: "#F5EEE7",
        marginTop: 64,
      }}
    >
      <div className="v-marquee-track">
        {[...items, ...items].map((item, i) => (
          <span
            key={i}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 16,
              padding: "0 24px",
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: i % 2 === 0 ? "#7A6A5D" : "#B8794E",
              whiteSpace: "nowrap",
            }}
          >
            {item}
            <span style={{ color: "#DBAB87", fontSize: 6 }}>◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── PROOF BAR ─── */
const proofItems = [
  { num: "4+", label: "Imóveis Gerenciados", sub: "Portfolio em crescimento", icon: <Building2 size={24} strokeWidth={1.5} /> },
  { num: "R$ 380", label: "ADR Médio", sub: "Acima da média João Pessoa", icon: <TrendingUp size={24} strokeWidth={1.5} /> },
  { num: "4.9★", label: "Rating Médio", sub: "Padrão Guest Favorite", icon: <Star size={24} strokeWidth={1.5} /> },
  { num: "+96%", label: "RevPAR vs Estático", sub: "Simulação Jd. Oceania", icon: <PieChart size={24} strokeWidth={1.5} /> },
];

function ProofBar() {
  return (
    <section style={{ background: "#FFFDF9", padding: "72px 0" }}>
      <div style={container}>
        <p
          style={{
            textAlign: "center",
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#B8794E",
            marginBottom: 44,
          }}
        >
          A Valora em números
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            borderTop: "1px solid #E8D8CB",
            borderBottom: "1px solid #E8D8CB",
          }}
          className="proof-grid-responsive"
        >
          {proofItems.map((item, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                padding: "40px 24px",
                borderRight: i < 3 ? "1px solid #E8D8CB" : "none",
              }}
            >
              <div style={{ color: "#B8794E", marginBottom: 16 }}>{item.icon}</div>
              <div
                className="v-serif"
                style={{
                  fontSize: 48,
                  fontWeight: 400,
                  color: "#2B1D15",
                  lineHeight: 1,
                  marginBottom: 6,
                }}
              >
                {item.num}
              </div>
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "#5F4B3D",
                  fontWeight: 600,
                }}
              >
                {item.label}
              </div>
              <div style={{ fontSize: 10, color: "#7A6A5D", marginTop: 3 }}>
                {item.sub}
              </div>
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @media (max-width: 640px) {
          .proof-grid-responsive {
            grid-template-columns: 1fr 1fr !important;
          }
          .proof-grid-responsive > div:nth-child(2),
          .proof-grid-responsive > div:nth-child(4) {
            border-right: none !important;
          }
          .proof-grid-responsive > div:nth-child(1),
          .proof-grid-responsive > div:nth-child(2) {
            border-bottom: 1px solid #E8D8CB;
          }
        }
      `}</style>
    </section>
  );
}

/* ─── PROBLEM ─── */
const problemItems = [
  {
    icon: <TrendingUp size={20} strokeWidth={1.5} />,
    title: "Precificação estática = perda estrutural de receita",
    text: "Em João Pessoa, a diferença entre o Réveillon e maio é de 8×. Uma diária fixa desperdiça o pico — e não salva o vale. O resultado: RevPAR até 50% abaixo do potencial.",
  },
  {
    icon: <Award size={20} strokeWidth={1.5} />,
    title: "Imóvel sem identidade = avaliação medíocre = ADR baixo, para sempre",
    text: "Fotos amadoras, amenidades genéricas e listing padrão resultam em avaliações 4.2–4.5. A diferença de 0,1 no rating impacta em média +R$ 15/noite no ADR. Acumula.",
  },
  {
    icon: <Eye size={20} strokeWidth={1.5} />,
    title: "Sem visibilidade real — só o repasse no final do mês",
    text: "A maioria dos proprietários não sabe qual foi sua ocupação, seu ADR vs mercado ou quantas noites ficaram vazias. Você não pode otimizar o que não mede.",
  },
];

function Problem() {
  return (
    <section style={{ ...sectionPad, background: "#FAF6F1" }}>
      <div style={container}>
        <Eyebrow>O que você está deixando na mesa</Eyebrow>
        <GoldLine />
        <SectionHeading maxWidth={680}>
          Imóveis de temporada sem gestão profissional perdem dinheiro todo mês.
        </SectionHeading>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 64,
            marginTop: 72,
            alignItems: "start",
          }}
          className="problem-grid-responsive"
        >
          {/* Pain points */}
          <div>
            {problemItems.map((item, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 20,
                  padding: "28px 0",
                  borderBottom: "1px solid #E8D8CB",
                  alignItems: "flex-start",
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    border: "1px solid #E8D8CB",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    color: "#B8794E",
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <p
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: "#2B1D15",
                      marginBottom: 6,
                      lineHeight: 1.35,
                    }}
                  >
                    {item.title}
                  </p>
                  <p style={{ fontSize: 13, color: "#5F4B3D", lineHeight: 1.75 }}>
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Bar chart */}
          <div
            style={{
              background: "#FFFDF9",
              border: "1px solid #E8D8CB",
              padding: "32px",
              borderRadius: 16,
            }}
          >
            <Eyebrow>Receita mensal ilustrativa — apto 2Q Jardim Oceania</Eyebrow>
            <div
              className="v-bar-chart"
              style={{ marginTop: 28, marginBottom: 16 }}
            >
              {[
                { label: "Gestão estática", val: "R$ 6,8k", h: 72, active: false },
                { label: "Sazonal manual", val: "R$ 10,4k", h: 110, active: false },
                { label: "Valora", val: "R$ 13,4k", h: 155, active: true },
              ].map((bar, i) => (
                <div key={i} className="v-bar-wrap">
                  <span
                    className={bar.active ? "v-serif" : ""}
                    style={{
                      fontSize: bar.active ? 15 : 12,
                      fontWeight: bar.active ? 500 : 400,
                      color: bar.active ? "#B8794E" : "#5F4B3D",
                    }}
                  >
                    {bar.val}
                  </span>
                  <div
                    className="v-bar"
                    style={{ height: bar.h, background: bar.active ? "#F5EEE7" : "#F0E8E0" }}
                  >
                    <div
                      className={`v-bar-fill${bar.active ? " active" : ""}`}
                      style={{ height: "100%" }}
                    />
                  </div>
                  <span
                    style={{
                      fontSize: 9,
                      color: bar.active ? "#B8794E" : "#7A6A5D",
                      letterSpacing: "0.08em",
                      textAlign: "center",
                      fontWeight: bar.active ? 700 : 400,
                    }}
                  >
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 9, color: "#7A6A5D", letterSpacing: "0.04em" }}>
              Médias anuais baseadas em dados AirDNA/Airbtics 2026.
            </p>
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .problem-grid-responsive { grid-template-columns: 1fr !important; gap: 48px !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── TRANSFORMATION / KITS ─── */
const kits = [
  {
    num: "01",
    icon: <Package size={24} strokeWidth={1.5} />,
    name: "Kit de Roupa de Cama",
    desc: "Enxoval premium Valora em 100% dos imóveis — percal 300 fios, travesseiros, edredons. A experiência começa antes de o hóspede sentar.",
  },
  {
    num: "02",
    icon: <Sparkles size={24} strokeWidth={1.5} />,
    name: "Kit de Amenidades",
    desc: "Produtos de banho e cuidado selecionados, com identidade visual Valora. O detalhe que transforma uma boa estadia em uma estadia inesquecível.",
  },
  {
    num: "03",
    icon: <Award size={24} strokeWidth={1.5} />,
    name: "Kit de Boas-Vindas",
    desc: "Boas-vindas personalizadas por Valora a cada check-in. A primeira impressão que se transforma em avaliação 5 estrelas.",
  },
];

const circuit = [
  { label: "Imóvel Valora", hi: true },
  { label: "Experiência superior", hi: false },
  { label: "Avaliações 4.9+", hi: false },
  { label: "Melhor ranking Airbnb", hi: false },
  { label: "Mais reservas", hi: false },
  { label: "ADR maior", hi: false },
  { label: "Mais retorno para você", hi: true },
];

function Transformation() {
  return (
    <section style={{ background: "#F5EEE7", ...sectionPad }}>
      <div style={container}>
        {/* Header */}
        <div style={{ maxWidth: 680, marginBottom: 72 }}>
          <Eyebrow>A Valora</Eyebrow>
          <GoldLine />
          <SectionHeading maxWidth={680}>
            Não somos uma gestora. Somos uma empresa de transformação de ativos.
          </SectionHeading>
          <p
            style={{
              marginTop: 16,
              fontSize: 15,
              lineHeight: 1.7,
              color: "#5F4B3D",
            }}
          >
            Cada imóvel gerenciado pela Valora recebe os três kits de experiência
            — instalados antes do primeiro check-in. É o que diferencia uma
            avaliação 4.5 de uma avaliação 4.9. E 4.9 muda o negócio.
          </p>
        </div>

        {/* Kit cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 20,
            marginBottom: 20,
          }}
          className="kits-grid-responsive"
        >
          {kits.map((kit) => (
            <div
              key={kit.num}
              className="v-card"
              style={{
                padding: "40px 36px",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <span
                className="v-serif"
                style={{
                  position: "absolute",
                  top: 12,
                  right: 18,
                  fontSize: "4.5rem",
                  fontWeight: 300,
                  color: "rgba(69,48,33,0.05)",
                  lineHeight: 1,
                  userSelect: "none",
                }}
              >
                {kit.num}
              </span>
              <div
                style={{
                  color: "#B8794E",
                  marginBottom: 20,
                  width: 40,
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #E8D8CB",
                }}
              >
                {kit.icon}
              </div>
              <h3
                className="v-serif"
                style={{
                  fontSize: "1.6rem",
                  fontWeight: 500,
                  color: "#2B1D15",
                  marginBottom: 10,
                }}
              >
                {kit.name}
              </h3>
              <p style={{ fontSize: 14, color: "#5F4B3D", lineHeight: 1.7 }}>
                {kit.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Circuit */}
        <div style={{ marginTop: 2 }}>
          <p
            style={{
              fontSize: 8,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#7A6A5D",
              marginBottom: 8,
            }}
          >
            O circuito virtuoso Valora
          </p>
          <div className="v-circuit">
            {circuit.map((step, i) => (
              <span key={i} style={{ display: "inline-flex", alignItems: "center" }}>
                <span
                  className={`v-circuit-step${step.hi ? " highlight" : ""}`}
                >
                  {step.label}
                </span>
                {i < circuit.length - 1 && (
                  <span className="v-circuit-arrow">→</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 768px) {
          .kits-grid-responsive { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── HOW IT WORKS ─── */
const steps = [
  {
    num: "01",
    title: "Diagnóstico",
    desc: "Visitamos o imóvel, avaliamos o potencial e apresentamos uma projeção de receita baseada em dados reais do mercado de JPA — sem custo, sem compromisso.",
    icon: <Search size={22} strokeWidth={1.5} />,
    items: [
      "Vistoria presencial do imóvel",
      "Análise de comp set por bairro e tipologia",
      "Projeção de RevPAR e receita anual",
      "Diagnóstico de melhorias (capex mínimo)",
    ],
  },
  {
    num: "02",
    title: "Transformação",
    desc: "Instalamos os kits Valora, realizamos ensaio fotográfico profissional e otimizamos o listing com copywriting focado em conversão.",
    icon: <Settings size={22} strokeWidth={1.5} />,
    items: [
      "Instalação dos 3 kits Valora",
      "Ensaio fotográfico profissional (30+ fotos)",
      "Criação/otimização do listing Airbnb + Booking",
      "Setup PriceLabs + configuração sazonal",
    ],
  },
  {
    num: "03",
    title: "Gestão Ativa",
    desc: "Pricing dinâmico, gestão de hóspedes 24/7, manutenção proativa, relatório mensal completo. Você só recebe.",
    icon: <Activity size={22} strokeWidth={1.5} />,
    items: [
      "Pricing dinâmico com revisão semanal",
      "Atendimento e check-in/out de hóspedes",
      "Manutenção preventiva e reativa",
      "Relatório mensal (RevPAR, ADR, NOI)",
    ],
  },
];

function HowItWorks() {
  return (
    <section id="how" style={{ ...sectionPad, background: "#FAF6F1" }}>
      <div style={container}>
        <Eyebrow>Como funciona</Eyebrow>
        <GoldLine />
        <SectionHeading maxWidth={560}>
          Do diagnóstico à receita otimizada, em 3 etapas.
        </SectionHeading>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 18,
            marginTop: 64,
          }}
          className="steps-grid-responsive"
        >
          {steps.map((step) => (
            <div
              key={step.num}
              className="v-card"
              style={{
                padding: "44px 36px",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <span
                className="v-serif"
                style={{
                  position: "absolute",
                  bottom: -8,
                  right: 12,
                  fontSize: "6rem",
                  fontWeight: 300,
                  color: "rgba(69,48,33,0.04)",
                  lineHeight: 1,
                  userSelect: "none",
                }}
              >
                {step.num}
              </span>

              <div
                style={{
                  color: "#B8794E",
                  marginBottom: 20,
                  width: 36,
                  height: 36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #E8D8CB",
                }}
              >
                {step.icon}
              </div>

              <span
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "#B8794E",
                  display: "block",
                  marginBottom: 8,
                }}
              >
                Etapa {step.num}
              </span>

              <h3
                className="v-serif"
                style={{
                  fontSize: "1.7rem",
                  fontWeight: 500,
                  color: "#2B1D15",
                  marginBottom: 4,
                }}
              >
                {step.title}
              </h3>

              <div
                style={{
                  width: 28,
                  height: 1,
                  background: "#B8794E",
                  margin: "16px 0",
                }}
              />

              <p
                style={{
                  fontSize: 13,
                  color: "#5F4B3D",
                  lineHeight: 1.75,
                  marginBottom: 20,
                }}
              >
                {step.desc}
              </p>

              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {step.items.map((item, i) => (
                  <li
                    key={i}
                    style={{
                      fontSize: 12,
                      color: "#5F4B3D",
                      padding: "8px 0",
                      borderBottom: "1px solid #E8D8CB",
                      display: "flex",
                      gap: 10,
                      alignItems: "flex-start",
                    }}
                  >
                    <span
                      style={{
                        color: "#B8794E",
                        flexShrink: 0,
                        fontWeight: 500,
                        marginTop: 1,
                      }}
                    >
                      —
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .steps-grid-responsive { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── RESULTS ─── */
const comparisons = [
  {
    property: "Apartamento 2 quartos · Jardim Oceania",
    before: { receita: "R$ 82.320", revpar: "R$ 226", ocup: "54%" },
    after: { receita: "R$ 161.286", revpar: "R$ 442", ocup: "70%" },
    uplift: "RevPAR +96%",
  },
  {
    property: "Studio 1 quarto · Manaíra",
    before: { receita: "R$ 48.000", revpar: "R$ 128", ocup: "55%" },
    after: { receita: "R$ 80.615", revpar: "R$ 215", ocup: "70%" },
    uplift: "RevPAR +68%",
  },
  {
    property: "Casa 4 quartos com piscina · Bessa",
    before: { receita: "R$ 111.200", revpar: "R$ 305", ocup: "38%" },
    after: { receita: "R$ 278.755", revpar: "R$ 763", ocup: "57%" },
    uplift: "RevPAR +150%",
  },
];

function Results() {
  return (
    <section id="results" style={{ ...sectionPad, background: "#F5EEE7" }}>
      <div style={container}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginBottom: 72,
            flexWrap: "wrap" as const,
            gap: 24,
          }}
        >
          <div>
            <Eyebrow>Resultados</Eyebrow>
            <GoldLine />
            <SectionHeading maxWidth={400}>
              Antes e depois.
              <br />
              Dados reais.
            </SectionHeading>
          </div>
          <p
            style={{
              fontSize: 10,
              color: "#7A6A5D",
              maxWidth: 280,
              textAlign: "right" as const,
              lineHeight: 1.65,
            }}
          >
            Simulações baseadas em dados de mercado AirDNA/Airbtics 2026 para
            João Pessoa. Resultados individuais variam.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 20,
          }}
          className="results-grid-responsive"
        >
          {comparisons.map((comp, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <p
                style={{
                  fontSize: 9,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "#7A6A5D",
                  paddingBottom: 10,
                  borderBottom: "1px solid #E8D8CB",
                  marginBottom: 2,
                }}
              >
                {comp.property}
              </p>

              {/* Before */}
              <div className="v-comp-before">
                <p
                  style={{
                    fontSize: 8,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "#7A6A5D",
                    marginBottom: 16,
                    fontWeight: 600,
                  }}
                >
                  Antes — gestão estática
                </p>
                {[
                  ["Receita Anual", comp.before.receita],
                  ["RevPAR", comp.before.revpar],
                  ["Ocupação", comp.before.ocup],
                ].map(([label, val]) => (
                  <div key={label} style={{ marginBottom: 12 }}>
                    <p
                      style={{
                        fontSize: 9,
                        color: "#7A6A5D",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        marginBottom: 2,
                      }}
                    >
                      {label}
                    </p>
                    <p
                      className="v-serif"
                      style={{
                        fontSize: "1.8rem",
                        fontWeight: 300,
                        lineHeight: 1,
                        color: "#5F4B3D",
                      }}
                    >
                      {val}
                    </p>
                  </div>
                ))}
              </div>

              {/* After */}
              <div className="v-comp-after">
                <p
                  style={{
                    fontSize: 8,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "#B8794E",
                    marginBottom: 16,
                    fontWeight: 700,
                  }}
                >
                  Depois — Valora
                </p>
                {[
                  ["Receita Anual", comp.after.receita],
                  ["RevPAR", comp.after.revpar],
                  ["Ocupação", comp.after.ocup],
                ].map(([label, val]) => (
                  <div key={label} style={{ marginBottom: 12 }}>
                    <p
                      style={{
                        fontSize: 9,
                        color: "#7A6A5D",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        marginBottom: 2,
                      }}
                    >
                      {label}
                    </p>
                    <p
                      className="v-serif"
                      style={{
                        fontSize: "1.8rem",
                        fontWeight: 300,
                        lineHeight: 1,
                        color: "#B8794E",
                      }}
                    >
                      {val}
                    </p>
                  </div>
                ))}
                <span className="v-uplift">{comp.uplift}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .results-grid-responsive { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── DARK SECTION — Por que Valora ─── */
const differentials = [
  {
    icon: <TrendingUp size={22} strokeWidth={1.5} />,
    title: "Pricing Dinâmico Profissional",
    desc: "Nunca o Smart Pricing nativo do Airbnb. Algoritmo PriceLabs calibrado ao calendário paraibano — Réveillon, Carnaval, São João, MEDTROP, Maratona JPA.",
    note: "Revisão humana semanal obrigatória",
  },
  {
    icon: <Package size={22} strokeWidth={1.5} />,
    title: "Kits de Experiência Valora",
    desc: "Instalados em 100% do portfolio antes do primeiro check-in. O diferencial físico que move a avaliação de 4.5 para 4.9 — e 4.9 muda o negócio.",
    note: "Enxoval + amenidades + welcome kit",
  },
  {
    icon: <BarChart2 size={22} strokeWidth={1.5} />,
    title: "Relatório Mensal Transparente",
    desc: "RevPAR, ADR, ocupação, receita bruta, NOI líquido, posição vs mercado e próximos 90 dias. Você sabe exatamente o que acontece com seu ativo.",
    note: "Comparativo de mercado incluído",
  },
  {
    icon: <Shield size={22} strokeWidth={1.5} />,
    title: "Gestão de Reputação",
    desc: "Superhost e Guest Favorite como meta operacional — não consequência. Cada avaliação gerenciada estrategicamente. Rating 4.9+ é meta de portfolio.",
    note: "+40% visibilidade no ranking Airbnb",
  },
  {
    icon: <Users size={22} strokeWidth={1.5} />,
    title: "Atendimento Dedicado",
    desc: "Um time especialista cuidando do seu imóvel como se fosse nosso. Comunicação proativa, sem sumiços e sem surpresas.",
    note: "Gestor dedicado por imóvel",
  },
  {
    icon: <Cpu size={22} strokeWidth={1.5} />,
    title: "Tecnologia e Inteligência",
    desc: "Ferramentas avançadas para decisões rápidas e precisas. Dados de mercado em tempo real para maximizar cada noite disponível.",
    note: "Painel proprietário em breve",
  },
];

function DarkSection() {
  return (
    <section className="v-dark-section">
      {/* Image */}
      <div style={{ position: "relative", minHeight: 600 }}>
        <Image
          src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85"
          alt="Imóvel premium Valora"
          fill
          className="v-img"
          sizes="50vw"
        />
      </div>

      {/* Content */}
      <div className="v-dark-content">
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#DBAB87",
            display: "block",
            marginBottom: 12,
          }}
        >
          Por que escolher a Valora
        </span>
        <div style={{ width: 36, height: 1, background: "#DBAB87", marginBottom: 24 }} />

        <h2
          className="v-serif"
          style={{
            fontSize: "clamp(36px, 3.4vw, 50px)",
            fontWeight: 500,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            color: "#F5F5F5",
            marginBottom: 44,
          }}
        >
          Mais que gestão.
          <br />
          É{" "}
          <em style={{ fontStyle: "italic", color: "#DBAB87" }}>
            valorização
          </em>{" "}
          do seu patrimônio.
        </h2>

        <div className="v-dark-grid">
          {differentials.map((item, i) => (
            <div key={i} className="v-dark-item">
              <div
                style={{
                  color: "#DBAB87",
                  marginBottom: 14,
                  width: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {item.icon}
              </div>
              <h4
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#F5F5F5",
                  marginBottom: 6,
                  lineHeight: 1.3,
                }}
              >
                {item.title}
              </h4>
              <p
                style={{
                  fontSize: 11,
                  color: "rgba(245,245,245,0.65)",
                  lineHeight: 1.7,
                  marginBottom: 8,
                }}
              >
                {item.desc}
              </p>
              <p
                style={{
                  fontSize: 9,
                  color: "#DBAB87",
                  letterSpacing: "0.06em",
                }}
              >
                → {item.note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── NEIGHBORHOODS ─── */
const neighborhoods = [
  {
    name: "Jardim Oceania",
    adr: "ADR R$ 290–360",
    occ: "Ocup. 55–62%",
    tag: "Frente-mar · Prédios novos\nMaior upside de ADR",
    featured: true,
  },
  {
    name: "Cabo Branco",
    adr: "ADR R$ 280–340",
    occ: "Ocup. 60–65%",
    tag: "Tradicional premium · Farol\nVista oriental",
    featured: false,
  },
  {
    name: "Tambaú",
    adr: "ADR R$ 240–290",
    occ: "Ocup. 58–63%",
    tag: "Coração turístico\nAlta demanda constante",
    featured: false,
  },
  {
    name: "Manaíra",
    adr: "ADR R$ 230–280",
    occ: "Ocup. 60–66%",
    tag: "Mix lazer + corporativo\nMelhor RevPAR ajustado ao risco",
    featured: false,
  },
  {
    name: "Bessa",
    adr: "ADR R$ 180–230",
    occ: "Ocup. 50–58%",
    tag: "Residencial · Famílias\nCasas grandes — maior delta absoluto",
    featured: false,
  },
];

function Neighborhoods() {
  return (
    <section id="neighborhoods" style={{ ...sectionPad, background: "#FAF6F1" }}>
      <div style={container}>
        <div style={{ maxWidth: 520, marginBottom: 64 }}>
          <Eyebrow>Onde atuamos</Eyebrow>
          <GoldLine />
          <SectionHeading maxWidth={520}>
            João Pessoa — dos bairros com maior ADR aos de melhor RevPAR ajustado.
          </SectionHeading>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, 1fr)",
            gap: 14,
          }}
          className="nb-grid-responsive"
        >
          {neighborhoods.map((nb) => (
            <div
              key={nb.name}
              style={{
                background: nb.featured ? "#FFFDF9" : "#F5EEE7",
                border: "1px solid #E8D8CB",
                borderTop: nb.featured
                  ? "2px solid #B8794E"
                  : "2px solid #E8D8CB",
                borderRadius: 14,
                boxShadow: nb.featured ? "0 12px 32px rgba(69,48,33,0.05)" : "none",
                padding: "28px 22px",
                transition: "border-top-color 0.2s, background 0.2s",
              }}
            >
              <h4
                className="v-serif"
                style={{
                  fontSize: "1.15rem",
                  fontWeight: 400,
                  color: "#2B1D15",
                  marginBottom: 8,
                }}
              >
                {nb.name}
              </h4>
              <p
                style={{
                  color: "#B8794E",
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 4,
                }}
              >
                {nb.adr}
              </p>
              <p style={{ color: "#5F4B3D", fontSize: 11, marginBottom: 8 }}>
                {nb.occ}
              </p>
              <p
                style={{
                  fontSize: 10,
                  color: "#7A6A5D",
                  lineHeight: 1.6,
                  whiteSpace: "pre-line",
                }}
              >
                {nb.tag}
              </p>
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @media (max-width: 1024px) {
          .nb-grid-responsive { grid-template-columns: repeat(3, 1fr) !important; }
        }
        @media (max-width: 640px) {
          .nb-grid-responsive { grid-template-columns: repeat(2, 1fr) !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── FOR WHOM ─── */
function ForWhom() {
  const yes = [
    "Tem apartamento, studio ou casa em João Pessoa",
    "Quer rentabilidade premium sem operar o dia a dia",
    "Quer saber exatamente o que acontece com seu ativo todo mês",
    "Entende que qualidade de experiência e ADR alto caminham juntos",
    "Busca uma parceria de longo prazo, não só um prestador de serviço",
    "Aceita que o imóvel precisará receber os kits Valora",
  ];
  const no = [
    "Quer definir as diárias manualmente ou vetar datas com frequência",
    "Prefere uma gestora que apenas repassa o dinheiro sem dados",
    "Busca a comissão mais baixa do mercado como critério único",
    "Não está disposto a investir no padrão mínimo do imóvel",
  ];

  return (
    <section style={{ ...sectionPad, background: "#F5EEE7" }}>
      <div style={container}>
        <Eyebrow>Para quem é a Valora</Eyebrow>
        <GoldLine />
        <SectionHeading maxWidth={600}>
          Não gerenciamos todos os imóveis.
          <br />
          Gerenciamos os que querem ser os melhores.
        </SectionHeading>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 20,
            marginTop: 64,
          }}
          className="forwhom-grid-responsive"
        >
          {/* Yes */}
          <div
            style={{
              background: "#FFFDF9",
              border: "1px solid #E8D8CB",
              borderTop: "2px solid #B8794E",
              borderRadius: 18,
              boxShadow: "0 12px 32px rgba(69,48,33,0.04)",
              padding: "48px 44px",
            }}
          >
            <h3
              className="v-serif"
              style={{
                fontSize: "1.3rem",
                fontWeight: 400,
                color: "#2B1D15",
                marginBottom: 24,
              }}
            >
              A Valora é para você se…
            </h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {yes.map((item, i) => (
                <li
                  key={i}
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                    padding: "10px 0",
                    borderBottom: "1px solid #E8D8CB",
                    fontSize: 13,
                    color: "#5F4B3D",
                    lineHeight: 1.5,
                  }}
                >
                  <Check
                    size={14}
                    strokeWidth={2}
                    style={{ color: "#B8794E", flexShrink: 0, marginTop: 2 }}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* No */}
          <div
            style={{
              background: "#F5EEE7",
              border: "1px solid #E8D8CB",
              borderTop: "2px solid #D8C6B7",
              borderRadius: 18,
              padding: "48px 44px",
            }}
          >
            <h3
              className="v-serif"
              style={{
                fontSize: "1.3rem",
                fontWeight: 400,
                color: "#2B1D15",
                marginBottom: 24,
              }}
            >
              Pode não ser o momento certo se…
            </h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {no.map((item, i) => (
                <li
                  key={i}
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                    padding: "10px 0",
                    borderBottom: "1px solid #E8D8CB",
                    fontSize: 13,
                    color: "#7A6A5D",
                    lineHeight: 1.5,
                  }}
                >
                  <X
                    size={14}
                    strokeWidth={2}
                    style={{ color: "#D8C6B7", flexShrink: 0, marginTop: 2 }}
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 768px) {
          .forwhom-grid-responsive { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── TESTIMONIALS ─── */
const testimonials = [
  {
    quote:
      "Tinha o mesmo imóvel há 2 anos com outra gestora. No primeiro Réveillon com a Valora fiz 3× o que faria antes. O relatório mensal mudou minha percepção sobre o que era possível.",
    author: "Ricardo M.",
    property: "Apartamento 2Q · Jardim Oceania",
  },
  {
    quote:
      "A diferença dos kits é real. Os hóspedes comentam sobre a roupa de cama e o kit de boas-vindas nas avaliações. Em 4 meses já somos Guest Favorite.",
    author: "Ana Paula L.",
    property: "Studio · Manaíra",
  },
];

function Testimonials() {
  return (
    <section style={{ ...sectionPad, background: "#FAF6F1" }}>
      <div style={container}>
        <Eyebrow>Proprietários Valora</Eyebrow>
        <GoldLine />
        <SectionHeading maxWidth={560}>
          Quem já entendeu que rentabilidade se constrói com método.
        </SectionHeading>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 20,
            marginTop: 64,
          }}
          className="test-grid-responsive"
        >
          {testimonials.map((t, i) => (
            <div
              key={i}
              className="v-card"
              style={{
                padding: "40px 36px",
              }}
            >
              <div
                className="v-serif"
                style={{
                  fontSize: "4rem",
                  color: "#DBAB87",
                  lineHeight: 0.7,
                  marginBottom: 16,
                  opacity: 0.6,
                }}
              >
                "
              </div>
              <p
                className="v-serif"
                style={{
                  fontSize: "1rem",
                  fontStyle: "italic",
                  color: "#5F4B3D",
                  lineHeight: 1.7,
                  marginBottom: 24,
                }}
              >
                {t.quote}
              </p>
              <div style={{ height: 1, background: "#E8D8CB", marginBottom: 16 }} />
              <p style={{ fontSize: 13, fontWeight: 600, color: "#2B1D15" }}>
                {t.author}
              </p>
              <p style={{ fontSize: 11, color: "#7A6A5D", marginTop: 3 }}>
                {t.property}
              </p>
              <p
                style={{
                  fontSize: 12,
                  color: "#B8794E",
                  marginTop: 6,
                  letterSpacing: "0.04em",
                }}
              >
                ★★★★★
              </p>
            </div>
          ))}

          {/* Placeholder */}
          <div
            style={{
              border: "1px dashed #D8C6B7",
              borderRadius: 18,
              padding: "40px 36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#F5EEE7",
            }}
          >
            <p
              style={{
                fontSize: 10,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "#B8794E",
                textAlign: "center",
              }}
            >
              Depoimento a adicionar
            </p>
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .test-grid-responsive { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── FINAL CTA ─── */
function FinalCTA() {
  return (
    <section
      id="final-cta"
      style={{ ...sectionPad, background: "#FAF6F1" }}
    >
      <div style={container}>
        <div
          style={{
            background: "#FFFDF9",
            border: "1px solid #E8D8CB",
            borderRadius: 20,
            padding: "64px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 24,
            boxShadow: "0 20px 80px rgba(69,48,33,0.08)",
          }}
          className="final-cta-responsive"
        >
          <Eyebrow>Vamos conversar</Eyebrow>
          <div style={{ width: 36, height: 1, background: "#B8794E" }} />
          <h2
            className="v-serif"
            style={{
              fontSize: "clamp(36px, 3.8vw, 56px)",
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              color: "#2B1D15",
              maxWidth: 600,
            }}
          >
            Descubra o{" "}
            <em style={{ fontStyle: "italic", color: "#B8794E" }}>
              potencial real
            </em>{" "}
            do seu imóvel.
          </h2>
          <p
            style={{
              fontSize: 15,
              lineHeight: 1.7,
              color: "#5F4B3D",
              maxWidth: 420,
            }}
          >
            Em 15 minutos de conversa, apresentamos uma projeção de receita
            baseada em dados reais do mercado de João Pessoa — sem custo, sem
            compromisso.
          </p>
          <a
            href="https://wa.me/5548999999999"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              height: 52,
              padding: "0 36px",
              borderRadius: 999,
              background: "#453021",
              color: "#F5F5F5",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
              letterSpacing: "0.04em",
            }}
          >
            <WppIcon />
            Falar com a Valora no WhatsApp
          </a>
          <p
            style={{
              fontSize: 10,
              color: "#7A6A5D",
              letterSpacing: "0.08em",
            }}
          >
            Diagnóstico gratuito · Sem compromisso · João Pessoa, PB
          </p>
        </div>
      </div>
      <style>{`
        @media (max-width: 640px) {
          .final-cta-responsive { padding: 40px 28px !important; }
        }
      `}</style>
    </section>
  );
}

/* ─── FOOTER ─── */
const footerCols = [
  {
    title: "Navegação",
    links: ["Sobre", "Serviços", "Para Proprietários", "Resultados", "Contato"],
  },
  {
    title: "Serviços",
    links: [
      "Gestão de Reservas",
      "Precificação Dinâmica",
      "Operação e Limpeza",
      "Marketing e Posicionamento",
      "Relatórios e Performance",
    ],
  },
];

function Footer() {
  return (
    <footer
      style={{
        position: "relative",
        background: "#FAF6F1",
        borderTop: "1px solid #E8D8CB",
        padding: "80px 48px 32px",
        overflow: "hidden",
      }}
    >
      {/* V watermark */}
      <span
        aria-hidden
        className="v-serif"
        style={{
          position: "absolute",
          right: 64,
          bottom: 24,
          fontSize: 320,
          fontWeight: 500,
          lineHeight: 1,
          color: "#453021",
          opacity: 0.06,
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        V
      </span>

      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr 1fr 1.2fr",
          gap: 64,
          alignItems: "start",
          position: "relative",
          zIndex: 1,
        }}
        className="footer-grid-responsive"
      >
        {/* Brand */}
        <div>
          <div
            className="v-serif"
            style={{
              fontSize: "1.5rem",
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#2B1D15",
            }}
          >
            VALORA
          </div>
          <p
            style={{
              fontSize: 14,
              color: "#5F4B3D",
              lineHeight: 1.7,
              marginTop: 16,
              marginBottom: 24,
              maxWidth: 300,
            }}
          >
            Gestão de temporada completa para proprietários que valorizam
            resultado, tranquilidade e excelência.
          </p>
          <div style={{ display: "flex", gap: 12 }}>
            {[
              { icon: <Instagram size={16} strokeWidth={1.5} />, label: "Instagram" },
              { icon: <Linkedin size={16} strokeWidth={1.5} />, label: "LinkedIn" },
              { icon: <MessageCircle size={16} strokeWidth={1.5} />, label: "WhatsApp" },
            ].map((s) => (
              <a
                key={s.label}
                href="#"
                aria-label={s.label}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  border: "1px solid #E8D8CB",
                  background: "#FFFDF9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#7A6A5D",
                  transition: "color 0.2s, border-color 0.2s",
                }}
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        {/* Link columns */}
        {footerCols.map((col) => (
          <div key={col.title}>
            <p
              style={{
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "#B8794E",
                marginBottom: 18,
                fontWeight: 700,
              }}
            >
              {col.title}
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 11 }}>
              {col.links.map((link) => (
                <li key={link}>
                  <a
                    href="#"
                    style={{
                      fontSize: 14,
                      color: "#5F4B3D",
                      textDecoration: "none",
                    }}
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Contact */}
        <div>
          <p
            style={{
              fontSize: 11,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#B8794E",
              marginBottom: 18,
              fontWeight: 700,
            }}
          >
            Contato
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 11 }}>
            <li style={{ fontSize: 14, color: "#5F4B3D" }}>contato@valoragestao.com.br</li>
            <li style={{ fontSize: 14, color: "#5F4B3D" }}>+55 83 99999-9999</li>
            <li style={{ fontSize: 14, color: "#5F4B3D" }}>João Pessoa, PB</li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div
        style={{
          maxWidth: 1280,
          margin: "56px auto 0",
          paddingTop: 24,
          borderTop: "1px solid #E8D8CB",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap" as const,
          gap: 12,
          position: "relative",
          zIndex: 1,
        }}
      >
        <span style={{ fontSize: 11, color: "#7A6A5D" }}>
          © 2026 Valora Gestão de Temporada. Todos os direitos reservados.
        </span>
        <div style={{ display: "flex", gap: 28 }}>
          <a href="#" style={{ fontSize: 11, color: "#7A6A5D", textDecoration: "none" }}>
            Política de Privacidade
          </a>
          <a href="#" style={{ fontSize: 11, color: "#7A6A5D", textDecoration: "none" }}>
            Termos de Uso
          </a>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .footer-grid-responsive { grid-template-columns: 1fr 1fr !important; gap: 40px !important; }
        }
        @media (max-width: 640px) {
          .footer-grid-responsive { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </footer>
  );
}

/* ─── PAGE ─── */
export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <MarqueeStrip />
        <ProofBar />
        <Problem />
        <Transformation />
        <HowItWorks />
        <Results />
        <DarkSection />
        <Neighborhoods />
        <ForWhom />
        <Testimonials />
        <FAQSection />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
