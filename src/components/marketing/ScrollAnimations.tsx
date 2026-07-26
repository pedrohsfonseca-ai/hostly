"use client";

import { useEffect } from "react";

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

/**
 * Scroll reveals com um único IntersectionObserver.
 * O estado escondido só existe sob a classe `.v-anim` (adicionada aqui):
 * sem JS — crawlers, navegador in-app do Facebook, JS desligado — a
 * página renderiza completa.
 */
export default function ScrollAnimations() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.querySelector(".v-sans");
    if (!root) return;

    const els = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]")
    );

    // Passo 1 — só leituras. Medir tudo de uma vez evita reflow forçado
    // a cada iteração (o loop antigo intercalava leitura e escrita).
    const limit = window.innerHeight * 1.4;
    const jaVisivel = els.map((el) => el.getBoundingClientRect().top < limit);

    // Passo 2 — só escritas, e fora do commit de hidratação.
    requestAnimationFrame(() => {
      els.forEach((el, i) => {
        if (jaVisivel[i]) el.classList.add("is-in");
      });
      root.classList.add("v-anim");
    });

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

    els.forEach((el, i) => {
      if (!jaVisivel[i]) io.observe(el);
    });

    return () => io.disconnect();
  }, []);

  return null;
}
