"use client";

/**
 * Página da diarista (sem login, pelo link do WhatsApp): confirmar, começar,
 * tirar as fotos padronizadas de cada cômodo e finalizar. O QA por foto roda
 * ao finalizar; se algo grave aparecer, a página mostra o que corrigir.
 */
import { use, useCallback, useEffect, useState } from "react";
import { Camera, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/loader";
import { YieldLogo } from "@/components/brand/yield-logo";
import { cn } from "@/lib/utils";

interface Comodo {
  comodo: string;
  descricao: string | null;
  referencia: string | null;
  foto: { url: string | null; enviadaEm: string; ok: boolean | null; falhas: { descricao: string; gravidade: string }[] } | null;
}

interface Dados {
  limpeza: { status: string; data: string; janelaInicio: string; janelaFim: string; qaMotivo: string | null };
  imovel: { nome: string; bairro: string; endereco: string | null; acesso: string | null; enxoval: string | null };
  comodos: Comodo[];
}

const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Fortaleza" });

/** Reduz a foto no celular antes de enviar (máx. 1600 px, JPEG). */
async function comprimir(arquivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Falha ao processar foto"))), "image/jpeg", 0.82));
}

export default function LimpezaCampoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(() => {
    return fetch(`/api/campo/limpeza/${token}`, { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, c: await r.json() }))
      .then(({ ok, c }) => (ok ? setDados(c) : setErro(c.error ?? "Link inválido")));
  }, [token]);

  useEffect(() => {
    fetch(`/api/campo/limpeza/${token}`, { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, c: await r.json() }))
      .then(({ ok, c }) => (ok ? setDados(c) : setErro(c.error ?? "Link inválido")));
  }, [token]);

  async function acao(nome: "confirmar" | "iniciar" | "finalizar") {
    setOcupado(nome);
    setAviso(null);
    const r = await fetch(`/api/campo/limpeza/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: nome }) });
    const c = await r.json();
    if (!r.ok) setAviso(c.error ?? "Não deu certo, tente de novo.");
    else if (nome === "finalizar") setAviso(c.status === "correcao" ? "Tem coisa para corrigir: veja os cômodos marcados." : "Enviado para revisão. Obrigado!");
    setOcupado(null);
    carregar();
  }

  async function enviarFoto(comodo: string, arquivo: File) {
    setOcupado(comodo);
    setAviso(null);
    try {
      const corpo = new FormData();
      corpo.append("comodo", comodo);
      corpo.append("foto", await comprimir(arquivo), "foto.jpg");
      const r = await fetch(`/api/campo/limpeza/${token}/foto`, { method: "POST", body: corpo });
      const c = await r.json();
      if (!r.ok) setAviso(c.error ?? "Falha ao enviar a foto");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Falha ao enviar a foto");
    }
    setOcupado(null);
    carregar();
  }

  if (erro) return <main className="flex min-h-screen items-center justify-center p-6 text-center text-muted-foreground">{erro}</main>;
  if (!dados) return <main className="flex min-h-screen items-center justify-center"><Spinner /></main>;

  const { limpeza, imovel, comodos } = dados;
  const st = limpeza.status;
  const fotografando = st === "em_andamento" || st === "correcao";
  const todasComFoto = comodos.length > 0 && comodos.every((c) => c.foto);

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col gap-4 bg-background p-4 pb-28">
      <header className="flex items-center justify-between">
        <YieldLogo className="h-6" />
        <span className="text-xs text-muted-foreground">Limpeza</span>
      </header>

      <section className="rounded-xl border border-border bg-card p-4">
        <h1 className="text-lg font-semibold text-foreground">{imovel.nome}</h1>
        <p className="text-sm text-muted-foreground">{imovel.bairro}</p>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-foreground">
          <Clock className="size-4" /> {limpeza.data.slice(8, 10)}/{limpeza.data.slice(5, 7)}, das {hora(limpeza.janelaInicio)} às {hora(limpeza.janelaFim)}
        </p>
        {imovel.endereco && <p className="mt-2 text-sm"><b>Endereço:</b> {imovel.endereco}</p>}
        {imovel.acesso && <p className="mt-1 whitespace-pre-line text-sm"><b>Acesso:</b> {imovel.acesso}</p>}
        {imovel.enxoval && <p className="mt-1 whitespace-pre-line text-sm"><b>Enxoval:</b> {imovel.enxoval}</p>}
      </section>

      {st === "correcao" && limpeza.qaMotivo && (
        <p className="flex gap-2 rounded-xl border border-danger/40 bg-danger-soft p-3 text-sm text-danger">
          <AlertTriangle className="size-5 shrink-0" /> {limpeza.qaMotivo}
        </p>
      )}
      {st === "em_qa" && <p className="rounded-xl bg-muted p-3 text-sm">Fotos enviadas. A equipe está revisando.</p>}
      {st === "aprovada" && <p className="flex gap-2 rounded-xl bg-success-soft p-3 text-sm text-success"><CheckCircle2 className="size-5" /> Limpeza aprovada. Obrigado!</p>}
      {st === "cancelada" && <p className="rounded-xl bg-muted p-3 text-sm">Esta limpeza foi cancelada.</p>}
      {aviso && <p className="rounded-xl bg-muted p-3 text-sm text-foreground">{aviso}</p>}

      {(fotografando || st === "em_qa" || st === "aprovada") && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Fotos por cômodo</h2>
          {comodos.length === 0 && <p className="text-sm text-muted-foreground">Este imóvel ainda não tem checklist de fotos. Avise a equipe.</p>}
          {comodos.map((c) => {
            const falhou = c.foto && c.foto.ok === false;
            return (
              <article key={c.comodo} className={cn("flex flex-col gap-2 rounded-xl border bg-card p-3", falhou ? "border-danger/50" : "border-border")}>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">{c.comodo}</h3>
                  {c.foto && c.foto.ok === true && <CheckCircle2 className="size-5 text-success" />}
                  {falhou && <AlertTriangle className="size-5 text-danger" />}
                </div>
                {c.descricao && <p className="text-sm text-body">{c.descricao}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <figure className="flex flex-col gap-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.referencia && <img src={c.referencia} alt={`Referência ${c.comodo}`} className="aspect-[4/3] w-full rounded-md object-cover" />}
                    <figcaption className="text-[11px] text-muted-foreground">Como deve ficar</figcaption>
                  </figure>
                  <figure className="flex flex-col gap-1">
                    {c.foto?.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.foto.url} alt={`Foto ${c.comodo}`} className="aspect-[4/3] w-full rounded-md object-cover" />
                    ) : (
                      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">Sem foto</div>
                    )}
                    <figcaption className="text-[11px] text-muted-foreground">Sua foto</figcaption>
                  </figure>
                </div>
                {falhou && c.foto!.falhas.length > 0 && (
                  <ul className="list-disc pl-5 text-sm text-danger">
                    {c.foto!.falhas.map((f, i) => <li key={i}>{f.descricao}</li>)}
                  </ul>
                )}
                {fotografando && (
                  <label className={cn("flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-border text-sm font-medium", ocupado === c.comodo && "opacity-50")}>
                    {ocupado === c.comodo ? <Spinner /> : <Camera className="size-4" />}
                    {c.foto ? "Tirar de novo" : "Tirar foto"}
                    <input type="file" accept="image/*" capture="environment" className="hidden" disabled={!!ocupado}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) enviarFoto(c.comodo, f); e.target.value = ""; }} />
                  </label>
                )}
              </article>
            );
          })}
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 p-3 backdrop-blur">
        <div className="mx-auto max-w-lg">
          {st === "convidada" && <Button size="lg" className="h-12 w-full" onClick={() => acao("confirmar")} disabled={!!ocupado}>{ocupado ? <Spinner /> : null} Confirmar que vou fazer</Button>}
          {st === "confirmada" && <Button size="lg" className="h-12 w-full" onClick={() => acao("iniciar")} disabled={!!ocupado}>{ocupado ? <Spinner /> : null} Cheguei, começar limpeza</Button>}
          {fotografando && (
            <Button size="lg" className="h-12 w-full" onClick={() => acao("finalizar")} disabled={!!ocupado || !todasComFoto}>
              {ocupado === "finalizar" ? <Spinner /> : <CheckCircle2 />} {todasComFoto ? "Finalizar e enviar" : "Tire todas as fotos para finalizar"}
            </Button>
          )}
          {st === "a_escalar" && <p className="text-center text-sm text-muted-foreground">Aguardando convite.</p>}
        </div>
      </div>
    </main>
  );
}
