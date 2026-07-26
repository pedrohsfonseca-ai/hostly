"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Eyebrow, SectionHeading } from "../ui";
import { WHATSAPP_URL } from "../data";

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

export default function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section
      id="faq"
      className="v-section"
      style={{ background: "#FFFDF9", paddingBottom: 168 }}
    >
      <div className="v-container">
        <div style={{ marginBottom: 56 }}>
          <Eyebrow>Perguntas frequentes</Eyebrow>
          <SectionHeading style={{ maxWidth: 560, marginTop: 16 }}>
            Tire suas dúvidas antes de conversar.
          </SectionHeading>
        </div>

        <div className="v-faq-layout">
          <div>
            <p className="v-body" style={{ marginBottom: 32 }}>
              Ainda ficou com alguma dúvida?{" "}
              <span style={{ color: "#2B1D15", fontWeight: 500 }}>
                Conta para a gente.
              </span>
            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="v-btn v-btn--primary"
            >
              Fale com um especialista
            </a>
          </div>

          <div>
            {faqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="v-faq-item" data-open={isOpen}>
                  <button
                    type="button"
                    className="v-faq-btn"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                  >
                    <span className="v-faq-q">{item.q}</span>
                    <span
                      className="v-faq-icon"
                      style={{ color: "#B8794E", flexShrink: 0, marginTop: 2 }}
                      aria-hidden
                    >
                      <Plus size={16} strokeWidth={1.5} />
                    </span>
                  </button>
                  <div className="v-faq-a-wrap" data-open={isOpen}>
                    <div>
                      <p className="v-faq-a">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
