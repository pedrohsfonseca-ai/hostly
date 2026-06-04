"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { label: "Sobre", href: "#sobre" },
  { label: "Serviços", href: "#processo" },
  { label: "Proprietários", href: "#processo" },
  { label: "Resultados", href: "#porque" },
  { label: "Contato", href: "#cta" },
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled ? "rgba(250,246,241,0.97)" : "transparent",
        boxShadow: scrolled ? "0 1px 0 #E8D8CB" : "none",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        height: 88,
      }}
    >
      <div
        className="flex items-center justify-between h-full"
        style={{ maxWidth: 1320, margin: "0 auto", padding: "0 48px" }}
      >
        {/* Logo */}
        <a href="/" style={{ textDecoration: "none" }}>
          <span
            className="v-serif"
            style={{
              fontSize: "1.7rem",
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#2B1D15",
            }}
          >
            VALORA
          </span>
        </a>

        {/* Desktop links — centered */}
        <nav
          className="hidden lg:flex items-center absolute left-1/2"
          style={{ gap: 40, transform: "translateX(-50%)" }}
        >
          {links.map((l, i) => (
            <a
              key={i}
              href={l.href}
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#2B1D15",
                textDecoration: "none",
                transition: "color 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#B8794E")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#2B1D15")}
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* Right — CTA + circular menu */}
        <div className="flex items-center gap-3">
          <a
            href="#cta"
            className="hidden md:inline-flex items-center"
            style={{
              height: 48,
              padding: "0 28px",
              borderRadius: 999,
              background: "#453021",
              color: "#F5F5F5",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
              transition: "background 0.2s, transform 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#2B1D15";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#453021";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            Fale com um especialista
          </a>

          <button
            aria-label="Menu"
            onClick={() => setOpen(!open)}
            className="flex items-center justify-center"
            style={{
              width: 48,
              height: 48,
              borderRadius: 999,
              border: "1px solid #E8D8CB",
              background: "#FFFDF9",
              color: "#2B1D15",
              cursor: "pointer",
            }}
          >
            {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Drawer */}
      {open && (
        <div
          style={{
            background: "#FAF6F1",
            borderTop: "1px solid #E8D8CB",
            padding: "24px 48px 32px",
          }}
        >
          {links.map((l, i) => (
            <a
              key={i}
              href={l.href}
              onClick={() => setOpen(false)}
              style={{
                display: "block",
                padding: "14px 0",
                borderBottom: "1px solid #E8D8CB",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#2B1D15",
                textDecoration: "none",
              }}
            >
              {l.label}
            </a>
          ))}
          <a
            href="#cta"
            onClick={() => setOpen(false)}
            style={{
              display: "inline-flex",
              marginTop: 24,
              height: 48,
              padding: "0 28px",
              borderRadius: 999,
              background: "#453021",
              color: "#F5F5F5",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
              alignItems: "center",
            }}
          >
            Fale com um especialista
          </a>
        </div>
      )}
    </header>
  );
}
