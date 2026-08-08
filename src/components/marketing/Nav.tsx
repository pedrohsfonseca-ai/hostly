"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NAV_LINKS, WHATSAPP_URL } from "./data";

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <header className={`v-nav${scrolled ? " is-scrolled" : ""}`}>
      <div className="v-nav-inner">
        <Link href="/" className="v-nav-logo" aria-label="Yield — início">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/yield-logo.svg" alt="Yield" width={144} height={28} />
        </Link>

        <nav className="v-nav-links" aria-label="Navegação principal">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="v-nav-link">
              {l.label}
            </a>
          ))}
        </nav>

        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="v-btn v-btn--primary"
        >
          Fale com um especialista
        </a>
      </div>
    </header>
  );
}
