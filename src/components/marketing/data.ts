/* Constantes de contacto e conversão da landing Yield */

// TODO: substituir pelo número real antes do lançamento
export const WHATSAPP_NUMBER = "5583999999999";

export const WHATSAPP_MESSAGE =
  "Olá! Tenho um imóvel e gostaria de saber mais sobre a gestão Yield.";

export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  WHATSAPP_MESSAGE
)}`;

// TODO: confirmar se o domínio de e-mail acompanha o rebranding para Yield
export const CONTACT_EMAIL = "contato@valoragestao.com.br";
export const PHONE_DISPLAY = "+55 83 99999-9999";
export const PHONE_TEL = "+5583999999999";
export const CITY = "João Pessoa, PB";

// TODO: trocar pela foto real de um imóvel da carteira (basta alterar aqui).
// Aceita caminho local — ex.: "/hero-imovel.jpg" com o arquivo em /public
export const HERO_IMAGE =
  "https://images.unsplash.com/photo-1600210492493-0946911123ea?auto=format&fit=crop&w=1400&q=85";
export const HERO_IMAGE_ALT =
  "Interior de apartamento de alto padrão gerido pela Yield";

/** Vitrine do hero — dados ILUSTRATIVOS, não de um imóvel real. */
export const HERO_SHOWCASE = {
  bairro: "Jardim Oceania",
  tipologia: "Flat · 1 quarto",
  inicio: "Gestão iniciada em Jan/2026",
  performanceLabel: "Performance média da carteira",
  performance: "+26%",
  performanceSub: "de receita mensal",
  antesLabel: "Antes da Yield",
  antes: "R$ 6.800",
  depoisLabel: "Com a gestão Yield",
  depois: "R$ 8.570",
  unidade: "/mês",
  metrica: "receita média",
};

/** Faixa de números — o destaque alinha com o +26% do hero. */
export const PROOF_HERO = {
  num: "+26%",
  label: "Receita vs média da região",
  sub: "Média da carteira",
};

export const PROOF_METRICS = [
  { num: "4.9", star: true, label: "Nota média da região" },
  { num: "1 mês", label: "Tempo médio até o imóvel virar preferência dos hóspedes" },
];

export const NAV_LINKS = [
  { label: "Como funciona", href: "#how" },
  { label: "Resultados", href: "#results" },
  { label: "FAQ", href: "#faq" },
];
