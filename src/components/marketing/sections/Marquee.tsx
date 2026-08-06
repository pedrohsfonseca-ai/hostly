const items = [
  "Gestão premium para hóspedes",
  "Atendimento personalizado",
  "Superhost",
  "Preferido dos hóspedes",
  "Especializado em João Pessoa",
  "Precificação dinâmica com IA",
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
