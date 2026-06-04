"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { label: "Como funciona", href: "#how" },
  { label: "Resultados", href: "#results" },
  { label: "Bairros", href: "#neighborhoods" },
  { label: "FAQ", href: "#faq" },
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 32);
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
        height: 72,
      }}
    >
      <div
        className="flex items-center justify-between h-full"
        style={{ maxWidth: 1280, margin: "0 auto", padding: "0 48px" }}
      >
        {/* Logo */}
        <a
          href="/"
          className="v-serif flex flex-col leading-none"
          style={{ textDecoration: "none" }}
        >
          <span
            style={{
              fontFamily: "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif",
              fontSize: "1.35rem",
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#2B1D15",
            }}
          >
            VALORA
          </span>
          <span
            style={{
              fontSize: "7px",
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "#7A6A5D",
              marginTop: 1,
            }}
          >
            Short Stay Management
          </span>
        </a>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center" style={{ gap: 36 }}>
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#7A6A5D",
                textDecoration: "none",
                transition: "color 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#2B1D15")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#7A6A5D")}
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* CTA */}
        <div className="flex items-center gap-3">
          <a
            href="#final-cta"
            className="hidden md:inline-flex items-center gap-2"
            style={{
              height: 44,
              padding: "0 24px",
              borderRadius: 999,
              background: "#453021",
              color: "#F5F5F5",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.04em",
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
            Falar com a Valora
          </a>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden flex items-center justify-center"
            onClick={() => setOpen(!open)}
            style={{
              width: 44,
              height: 44,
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

      {/* Mobile drawer */}
      {open && (
        <div
          style={{
            background: "#FAF6F1",
            borderTop: "1px solid #E8D8CB",
            padding: "24px 28px 32px",
          }}
        >
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              style={{
                display: "block",
                padding: "14px 0",
                borderBottom: "1px solid #E8D8CB",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#5F4B3D",
                textDecoration: "none",
              }}
            >
              {l.label}
            </a>
          ))}
          <a
            href="#final-cta"
            onClick={() => setOpen(false)}
            style={{
              display: "inline-flex",
              marginTop: 24,
              height: 44,
              padding: "0 24px",
              borderRadius: 999,
              background: "#453021",
              color: "#F5F5F5",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.04em",
              textDecoration: "none",
              alignItems: "center",
            }}
          >
            Falar com a Valora
          </a>
        </div>
      )}
    </header>
  );
}
