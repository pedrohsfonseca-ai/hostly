import { Instagram, Linkedin, MessageCircle, Mail, Phone, MapPin } from "lucide-react";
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
  { label: "Bairros", href: "#neighborhoods" },
  { label: "Depoimentos", href: "#depoimentos" },
  { label: "FAQ", href: "#faq" },
];

const services = [
  "Gestão de Reservas",
  "Precificação Dinâmica",
  "Operação e Limpeza",
  "Marketing e Posicionamento",
  "Relatórios e Performance",
];

// TODO: preencher URLs reais das redes sociais antes do lançamento
const socials = [
  { Icon: Instagram, label: "Instagram", href: "#" },
  { Icon: Linkedin, label: "LinkedIn", href: "#" },
  { Icon: MessageCircle, label: "WhatsApp", href: WHATSAPP_URL },
];

export default function Footer() {
  return (
    <footer className="v-footer">
      <span aria-hidden className="v-footer-watermark">
        V
      </span>

      <div className="v-container">
        <div className="v-footer-grid">
          <div>
            <div
              style={{
                fontSize: "1.3rem",
                fontWeight: 700,
                letterSpacing: "0.3em",
                textTransform: "uppercase",
                color: "#2B1D15",
              }}
            >
              VALORA
            </div>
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
          <span>© 2026 Valora Gestão de Temporada. Todos os direitos reservados.</span>
          <div style={{ display: "flex", gap: 28 }}>
            {/* TODO: criar páginas legais antes do lançamento */}
            <a href="#">Política de Privacidade</a>
            <a href="#">Termos de Uso</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
