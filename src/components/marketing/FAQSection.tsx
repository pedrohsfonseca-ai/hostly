"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";

const faqs = [
  {
    q: "Como é calculada a comissão da Valora?",
    a: "Temos um modelo simples e transparente — conversamos sobre isso na primeira reunião. Não há taxas ocultas, e você verá a estrutura completa antes de assinar qualquer coisa.",
  },
  {
    q: "O que acontece com as minhas reservas atuais?",
    a: "Fazemos a transição de forma organizada. Reservas já confirmadas são honradas normalmente. O processo é planejado para não impactar a receita do período de transição.",
  },
  {
    q: "Preciso ter (ou criar) uma conta no Airbnb?",
    a: "Não. Gerenciamos na conta institucional da Valora. Isso garante que as avaliações fiquem consolidadas e que você não precise operar nenhuma plataforma.",
  },
  {
    q: "Posso cancelar o contrato quando quiser?",
    a: "Sim, com aviso prévio estabelecido em contrato. Sem burocracia excessiva — acreditamos que parceria boa não precisa de grilhão. Os detalhes são definidos na proposta.",
  },
  {
    q: "Com que frequência recebo relatórios?",
    a: "Todo mês, com dados reais: receita bruta, taxas OTA, comissão, NOI líquido, ocupação, ADR, RevPAR comparativo com o mercado e previsão dos próximos 90 dias.",
  },
  {
    q: "Preciso reformar ou mobiliar o imóvel antes?",
    a: "Não necessariamente. Avaliamos no diagnóstico e indicamos apenas o que é essencial para o padrão Valora. Os kits de experiência são fornecidos e instalados por nós.",
  },
];

export default function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section id="faq" style={{ padding: "96px 0", background: "#F5EEE7" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 48px" }}>
        {/* Header */}
        <div style={{ marginBottom: 56 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#B8794E",
            }}
          >
            Perguntas frequentes
          </span>
          <div style={{ width: 36, height: 1, background: "#B8794E", margin: "14px 0" }} />
          <h2
            className="v-serif"
            style={{
              fontSize: "clamp(32px, 3vw, 48px)",
              fontWeight: 300,
              lineHeight: 1.1,
              color: "#2B1D15",
              maxWidth: 560,
            }}
          >
            Tire suas dúvidas antes de conversar.
          </h2>
        </div>

        {/* Layout */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 2fr",
            gap: 64,
            alignItems: "start",
          }}
          className="faq-layout-responsive"
        >
          {/* Sidebar */}
          <div>
            <p
              style={{
                fontSize: 15,
                lineHeight: 1.7,
                color: "#5F4B3D",
                marginBottom: 32,
              }}
            >
              Ainda ficou com alguma dúvida?{" "}
              <span style={{ color: "#2B1D15", fontWeight: 500 }}>
                Conta para a gente.
              </span>
            </p>
            <a
              href="#final-cta"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                height: 48,
                padding: "0 28px",
                borderRadius: 999,
                background: "#453021",
                color: "#F5F5F5",
                fontSize: 13,
                fontWeight: 700,
                textDecoration: "none",
                transition: "background 0.2s, transform 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#2B1D15";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#453021";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              Falar com a Valora
            </a>
          </div>

          {/* Accordion */}
          <div>
            {faqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={idx}
                  className="v-faq-item"
                  data-open={isOpen ? "true" : "false"}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  style={{
                    borderRadius: idx === 0 ? "12px 12px 0 0" : idx === faqs.length - 1 ? "0 0 12px 12px" : 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 16,
                    }}
                  >
                    <span
                      className="v-serif"
                      style={{
                        fontSize: "1.05rem",
                        fontWeight: 400,
                        color: "#2B1D15",
                        lineHeight: 1.35,
                      }}
                    >
                      {item.q}
                    </span>
                    <span style={{ color: "#B8794E", flexShrink: 0, marginTop: 2 }}>
                      {isOpen ? (
                        <Minus size={16} strokeWidth={1.5} />
                      ) : (
                        <Plus size={16} strokeWidth={1.5} />
                      )}
                    </span>
                  </div>
                  {isOpen && (
                    <p
                      style={{
                        marginTop: 12,
                        fontSize: 14,
                        lineHeight: 1.75,
                        color: "#5F4B3D",
                      }}
                    >
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .faq-layout-responsive {
            grid-template-columns: 1fr !important;
            gap: 40px !important;
          }
        }
      `}</style>
    </section>
  );
}
