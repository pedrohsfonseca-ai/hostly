import { Check, X } from "lucide-react";
import { Eyebrow, GoldLine, SectionHeading } from "../ui";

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

export default function ForWhom() {
  return (
    <section id="para-quem" className="v-section" style={{ background: "#F5EEE7" }}>
      <div className="v-container">
        <Eyebrow>Para quem é a Valora</Eyebrow>
        <GoldLine />
        <SectionHeading style={{ maxWidth: 600 }}>
          Não gerenciamos todos os imóveis.
          <br />
          Gerenciamos os que querem ser os melhores.
        </SectionHeading>

        <div className="v-grid-2" style={{ marginTop: 64 }}>
          <div className="v-fw-card v-fw-card--yes">
            <h3
              className="v-serif"
              style={{ fontSize: "1.3rem", fontWeight: 500, color: "#2B1D15", marginBottom: 24 }}
            >
              A Valora é para você se…
            </h3>
            <ul className="v-fw-list">
              {yes.map((item) => (
                <li key={item}>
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

          <div className="v-fw-card v-fw-card--no">
            <h3
              className="v-serif"
              style={{ fontSize: "1.3rem", fontWeight: 500, color: "#2B1D15", marginBottom: 24 }}
            >
              Pode não ser o momento certo se…
            </h3>
            <ul className="v-fw-list">
              {no.map((item) => (
                <li key={item} style={{ color: "#7A6A5D" }}>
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
    </section>
  );
}
