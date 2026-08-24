import Image from "next/image";
import { SectionCTA } from "../ui";

const perfis = [
  {
    num: "01",
    title: "Está insatisfeito com a gestora atual",
    desc: "Você recebe um valor todo mês e não sabe de onde ele veio. Não sabe quantas noites ficaram vazias, por que a diária estava naquele preço, nem o que foi feito para melhorar. Aqui você vê o número e o raciocínio por trás dele, e conversa com quem toma a decisão.",
  },
  {
    num: "02",
    title: "Faz a gestão por conta própria",
    desc: "Você aprendeu no susto: responder mensagem de madrugada, correr atrás de faxineira, decidir preço no achismo. Funciona, mas consome seu tempo e ainda deixa dinheiro na mesa. A gente assume a operação inteira e o resultado costuma subir, não cair.",
  },
  {
    num: "03",
    title: "Quer migrar do aluguel tradicional para temporada",
    desc: "Contrato de doze meses dá previsibilidade, mas trava o valor e o uso do imóvel. Temporada rende mais em João Pessoa e devolve as datas para você, desde que alguém opere com método. Fazemos a transição inteira, do primeiro anúncio ao primeiro hóspede.",
  },
  {
    num: "04",
    title: "Tem um imóvel parado",
    desc: "Todo mês ele custa condomínio, IPTU e manutenção, e não devolve nada. Um apartamento vazio não é patrimônio guardado, é despesa recorrente. Mostramos no diagnóstico o que ele pode gerar antes de você decidir qualquer coisa.",
  },
];

export default function WhyYield() {
  return (
    <section id="porque" className="v-dark-section">
      {/* altura via classe, não inline: no mobile 600px equivaliam a uma
          tela inteira de foto antes de o usuário chegar ao título */}
      <div className="v-dark-media">
        <Image
          src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85"
          alt="Casa de alto padrão ao entardecer, gerida pela Yield"
          fill
          className="v-img"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>

      <div className="v-dark-content">
        <span className="v-dark-eyebrow">Para quem é a Yield</span>
        <div className="v-dark-line" />

        <h2 className="v-serif v-dark-title">
          A Yield é para <em>você que</em>:
        </h2>

        <div className="v-dark-grid" data-reveal data-reveal-stagger>
          {perfis.map(({ num, title, desc }) => (
            <div key={num} className="v-dark-item">
              <span className="v-dark-item-num" aria-hidden>
                {num}
              </span>
              <h4>{title}</h4>
              <p>{desc}</p>
            </div>
          ))}
        </div>

        <SectionCTA origem="para_quem_e" variant="light">Falar com um especialista</SectionCTA>
      </div>
    </section>
  );
}
