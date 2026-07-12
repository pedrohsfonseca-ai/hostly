const items = [
  "Jardim Oceania", "Cabo Branco", "Tambaú", "Manaíra", "Bessa",
  "Pricing Dinâmico", "Superhost", "Guest Favorite",
  "Kit de Experiência Valora", "Relatório Mensal",
  "Asset Management", "PriceLabs",
];

function Row({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="v-marquee-row" aria-hidden={hidden}>
      {items.map((item) => (
        <span key={item} className="v-marquee-item">
          {item}
          <span className="v-marquee-dot" aria-hidden>◆</span>
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  return (
    <div className="v-marquee-strip">
      <div className="v-marquee-track">
        <Row />
        <Row hidden />
      </div>
    </div>
  );
}
