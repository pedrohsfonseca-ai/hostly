"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { X, Check } from "lucide-react";

import {
  coletarAtribuicao,
  novoEventId,
  trackPixel,
  trackPixelCustom,
} from "@/lib/tracking";

const PERFIS = [
  { valor: "ja_tenho_no_airbnb", rotulo: "Já tenho imóvel no Airbnb" },
  { valor: "imovel_parado", rotulo: "Tenho imóvel parado e quero colocar no Airbnb" },
  { valor: "quero_investir", rotulo: "Quero investir em um imóvel" },
];

type Estado = "form" | "enviando" | "sucesso";

const LeadModalContext = createContext<(origem: string) => void>(() => {});

/** Qualquer CTA da página chama isto para abrir o popup. */
export function useLeadModal() {
  return useContext(LeadModalContext);
}

export function LeadModalProvider({ children }: { children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [origem, setOrigem] = useState("desconhecida");
  const [estado, setEstado] = useState<Estado>("form");
  const [erro, setErro] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const primeiroCampoRef = useRef<HTMLInputElement>(null);
  const gatilhoRef = useRef<HTMLElement | null>(null);

  const abrir = useCallback((deOnde: string) => {
    // guarda quem abriu para devolver o foco ao fechar
    gatilhoRef.current = document.activeElement as HTMLElement | null;
    setOrigem(deOnde);
    setEstado("form");
    setErro(null);
    setAberto(true);
    trackPixelCustom("AbriuFormulario", { origem: deOnde });
  }, []);

  const fechar = useCallback(() => {
    setAberto(false);
    gatilhoRef.current?.focus?.();
  }, []);

  // Esc fecha, e o scroll do fundo trava enquanto o popup está aberto
  useEffect(() => {
    if (!aberto) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
    };
    document.addEventListener("keydown", onKey);

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    primeiroCampoRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflowAnterior;
    };
  }, [aberto, fechar]);

  // mantém o Tab dentro do popup — sem isso o foco escapa para a página atrás
  const onKeyDownDialog = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const focaveis = dialogRef.current.querySelectorAll<HTMLElement>(
      'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
    );
    if (focaveis.length === 0) return;
    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];

    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setEstado("enviando");

    const form = new FormData(e.currentTarget);
    const eventId = novoEventId();

    const payload = {
      nome: String(form.get("nome") ?? ""),
      email: String(form.get("email") ?? ""),
      telefone: String(form.get("telefone") ?? ""),
      perfil: String(form.get("perfil") ?? ""),
      website: String(form.get("website") ?? ""), // honeypot
      origem,
      eventId,
      ...coletarAtribuicao(),
    };

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErro(data?.error ?? "Não foi possível enviar. Tente novamente.");
        setEstado("form");
        return;
      }

      // mesmo event_id do envio server-side: o Meta deduplica e conta uma só
      trackPixel("Lead", { content_name: origem }, eventId);
      setEstado("sucesso");
    } catch {
      setErro("Falha de conexão. Verifique sua internet e tente de novo.");
      setEstado("form");
    }
  }

  return (
    <LeadModalContext.Provider value={abrir}>
      {children}

      {aberto && (
        <div className="v-modal-overlay" onMouseDown={fechar}>
          <div
            ref={dialogRef}
            className="v-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="v-modal-titulo"
            onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={onKeyDownDialog}
          >
            <button className="v-modal-fechar" onClick={fechar} aria-label="Fechar">
              <X size={18} strokeWidth={1.5} />
            </button>

            {estado === "sucesso" ? (
              <div className="v-modal-sucesso">
                <span className="v-modal-check" aria-hidden>
                  <Check size={26} strokeWidth={2} />
                </span>
                <h2 id="v-modal-titulo" className="v-serif v-modal-titulo">
                  Recebemos seus dados.
                </h2>
                <p className="v-modal-sub">
                  Um especialista da Yield entra em contato em até um dia útil
                  para agendar o diagnóstico do seu imóvel.
                </p>
                <button className="v-btn v-btn--primary" onClick={fechar}>
                  Fechar
                </button>
              </div>
            ) : (
              <>
                <h2 id="v-modal-titulo" className="v-serif v-modal-titulo">
                  Diagnóstico gratuito do seu imóvel
                </h2>
                <p className="v-modal-sub">
                  Preencha e um especialista entra em contato. Sem custo e sem
                  compromisso.
                </p>

                <form onSubmit={onSubmit} noValidate>
                  {/* honeypot: invisível para gente, irresistível para bot */}
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="v-hp"
                  />

                  <label className="v-campo">
                    <span>Nome</span>
                    <input
                      ref={primeiroCampoRef}
                      name="nome"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Seu nome completo"
                    />
                  </label>

                  <label className="v-campo">
                    <span>E-mail</span>
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      placeholder="voce@email.com"
                    />
                  </label>

                  <label className="v-campo">
                    <span>Telefone</span>
                    <input
                      name="telefone"
                      type="tel"
                      required
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="(83) 99999-9999"
                    />
                  </label>

                  <fieldset className="v-campo v-campo--perfil">
                    <legend>Qual seu perfil?</legend>
                    {PERFIS.map((p, i) => (
                      <label key={p.valor} className="v-radio">
                        <input
                          type="radio"
                          name="perfil"
                          value={p.valor}
                          required
                          defaultChecked={i === 0}
                        />
                        <span>{p.rotulo}</span>
                      </label>
                    ))}
                  </fieldset>

                  {erro && (
                    <p className="v-modal-erro" role="alert">
                      {erro}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="v-btn v-btn--primary v-modal-enviar"
                    disabled={estado === "enviando"}
                  >
                    {estado === "enviando" ? "Enviando…" : "Quero meu diagnóstico"}
                  </button>

                  <p className="v-modal-legal">
                    Ao enviar, você concorda com nossa{" "}
                    <a href="/politica-de-privacidade" target="_blank" rel="noopener">
                      Política de Privacidade
                    </a>
                    .
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </LeadModalContext.Provider>
  );
}
