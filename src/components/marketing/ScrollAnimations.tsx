"use client";

import { useEffect } from "react";

/**
 * Scroll reveals com um único IntersectionObserver.
 * O estado escondido só existe sob a classe `.v-anim` (adicionada aqui):
 * sem JS — crawlers, Facebook in-app browser, JS desligado — a página
 * renderiza completa. Elementos já visíveis no load nunca são escondidos.
 */
export default function ScrollAnimations() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.querySelector(".v-sans");
    if (!root) return;

    const els = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]")
    );

    els.forEach((el) => {
      if (el.hasAttribute("data-reveal-stagger")) {
        Array.from(el.children).forEach((child, i) => {
          (child as HTMLElement).style.transitionDelay = `${i * 80}ms`;
        });
      }
      // já está no viewport? nunca esconder — protege o above-the-fold
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        el.classList.add("is-in");
      }
    });

    root.classList.add("v-anim");

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 }
    );

    els.forEach((el) => {
      if (!el.classList.contains("is-in")) io.observe(el);
    });

    return () => io.disconnect();
  }, []);

  return null;
}
