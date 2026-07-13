import { Eyebrow, SectionHeading } from "../ui";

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

function MetricRows({
  data,
  gold = false,
}: {
  data: { receita: string; revpar: string; ocup: string };
  gold?: boolean;
}) {
  const rows = [
    ["Receita Anual", data.receita],
    ["RevPAR", data.revpar],
    ["Ocupação", data.ocup],
  ];
  return (
    <>
      {rows.map(([label, val]) => (
        <div key={label} className="v-comp-row">
          <p className="v-comp-row-label">{label}</p>
          <p className={`v-serif v-comp-row-val${gold ? " v-comp-row-val--gold" : ""}`}>
            {val}
          </p>
        </div>
      ))}
    </>
  );
}

export default function Results() {
  return (
    <section id="results" className="v-section" style={{ background: "#F5EEE7" }}>
      <div className="v-container">
        <div className="v-results-header">
          <div>
            <Eyebrow>Resultados</Eyebrow>
            <SectionHeading style={{ maxWidth: 400, marginTop: 16 }}>
              Antes e depois.
              <br />
              <em>Dados reais.</em>
            </SectionHeading>
          </div>
          <p className="v-results-caveat">
            Simulações baseadas em dados de mercado AirDNA/Airbtics 2026 para
            João Pessoa. Resultados individuais variam.
          </p>
        </div>

        <div className="v-grid-3" data-reveal data-reveal-stagger>
          {comparisons.map((comp) => (
            <div key={comp.property} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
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

              <div className="v-comp-before">
                <p className="v-comp-tag v-comp-tag--before">Antes — gestão estática</p>
                <MetricRows data={comp.before} />
              </div>

              <div className="v-comp-after">
                <p className="v-comp-tag v-comp-tag--after">Depois — Valora</p>
                <MetricRows data={comp.after} gold />
                <span className="v-uplift">{comp.uplift}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
