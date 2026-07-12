/* Constantes de contacto e conversão da landing Valora */

// TODO: substituir pelo número real antes do lançamento
export const WHATSAPP_NUMBER = "5583999999999";

export const WHATSAPP_MESSAGE =
  "Olá! Tenho um imóvel e gostaria de saber mais sobre a gestão Valora.";

export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  WHATSAPP_MESSAGE
)}`;

export const CONTACT_EMAIL = "contato@valoragestao.com.br";
export const PHONE_DISPLAY = "+55 83 99999-9999";
export const PHONE_TEL = "+5583999999999";
export const CITY = "João Pessoa, PB";

export const NAV_LINKS = [
  { label: "Como funciona", href: "#how" },
  { label: "Resultados", href: "#results" },
  { label: "Bairros", href: "#neighborhoods" },
  { label: "FAQ", href: "#faq" },
];
