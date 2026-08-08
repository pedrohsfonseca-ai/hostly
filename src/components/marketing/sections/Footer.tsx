import Link from "next/link";
import { MessageCircle, Mail, Phone, MapPin } from "lucide-react";
import {
  WHATSAPP_URL,
  CONTACT_EMAIL,
  PHONE_DISPLAY,
  PHONE_TEL,
  CITY,
} from "../data";

const navLinks = [
  { label: "Como funciona", href: "#how" },
  { label: "Resultados", href: "#results" },
  { label: "FAQ", href: "#faq" },
];

const services = [
  "Gestão de Reservas",
  "Precificação Dinâmica",
  "Operação e Limpeza",
  "Marketing e Posicionamento",
  "Relatórios e Performance",
];

/**
 * Instagram e LinkedIn removidos até existirem perfis reais: link morto
 * em rodapé custa confiança, justamente onde o visitante checa se a
 * empresa é séria. Basta acrescentá-los aqui quando houver URL.
 */
const socials = [
  { Icon: MessageCircle, label: "WhatsApp", href: WHATSAPP_URL },
];

export default function Footer() {
  return (
    <footer className="v-footer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        aria-hidden
        alt=""
        src="/brand/yield-mark.svg"
        className="v-footer-watermark"
        width={432}
        height={300}
      />

      <div className="v-container">
        <div className="v-footer-grid">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/yield-logo.svg" alt="Yield" width={134} height={26} />
            <p
              className="v-body"
              style={{ fontSize: 14, marginTop: 16, marginBottom: 24, maxWidth: 300 }}
            >
              Gestão de temporada completa para proprietários que valorizam
              resultado, tranquilidade e excelência.
            </p>
            <div style={{ display: "flex", gap: 12 }}>
              {socials.map(({ Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="v-social-btn"
                  {...(href.startsWith("http")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  <Icon size={16} strokeWidth={1.5} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <p className="v-footer-col-title">Navegação</p>
            <ul className="v-footer-links">
              {navLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="v-footer-col-title">Serviços</p>
            <ul className="v-footer-links">
              {services.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <div>
            <p className="v-footer-col-title">Contato</p>
            <ul className="v-footer-links">
              <li style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Mail size={14} strokeWidth={1.5} style={{ color: "#B8794E", flexShrink: 0 }} />
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Phone size={14} strokeWidth={1.5} style={{ color: "#B8794E", flexShrink: 0 }} />
                <a href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <MapPin size={14} strokeWidth={1.5} style={{ color: "#B8794E", flexShrink: 0 }} />
                {CITY}
              </li>
            </ul>
          </div>
        </div>

        <div className="v-footer-bottom">
          <span>© 2026 Yield Gestão de Temporada. Todos os direitos reservados.</span>
          <div style={{ display: "flex", gap: 28 }}>
            <Link href="/politica-de-privacidade">Política de Privacidade</Link>
            <Link href="/termos">Termos de Uso</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
