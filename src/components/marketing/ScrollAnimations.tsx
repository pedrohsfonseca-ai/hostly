"use client";

import { useEffect } from "react";

/**
 * Scroll reveals com um único IntersectionObserver.
 * O estado escondido só existe sob a classe `.v-anim` (adicionada aqui):
 * sem JS — crawlers, Facebook in-app browser, JS desligado — a página
 * renderiza completa. Elementos já visíveis no load nunca são escondidos.
 */
/**
 * Anima um número de 0 até o alvo. O valor final já vem renderizado no
 * HTML, então sem JS (ou com reduced-motion) o texto correto permanece.
 */
function countUp(el: HTMLElement) {
  const target = Number(el.dataset.countup);
  if (!Number.isFinite(target) || el.dataset.counted === "1") return;
  el.dataset.counted = "1";

  const prefix = el.dataset.prefix ?? "";
  const fmt = new Intl.NumberFormat("pt-BR");
  const duration = 1000;
  const start = performance.now();

  const frame = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 4); // ease-out-quart
    el.textContent = prefix + fmt.format(Math.round(target * eased));
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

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
            entry.target
              .querySelectorAll<HTMLElement>("[data-countup]")
              .forEach((n) => setTimeout(() => countUp(n), 500));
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
