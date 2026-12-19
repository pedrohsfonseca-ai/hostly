"use client";

/**
 * Manual do imóvel: preenchível em 30 minutos, no celular, durante a visita.
 * Tudo que estiver aqui vira fonte citável pelo agente de atendimento e
 * pelas mensagens programadas.
 */
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Check } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/loader";

interface Referencia {
  id: string;
  comodo: string;
  descricao: string | null;
  url: string | null;
}

/** Foto padrão de cada cômodo: é o checklist da diarista e a base do QA por visão. */
function ReferenciasLimpeza({ imovelId }: { imovelId: string }) {
  const [refs, setRefs] = useState<Referencia[]>([]);
  const [comodo, setComodo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const carregar = useCallback(() => {
    return fetch(`/api/imoveis/${imovelId}/referencias`)
      .then((r) => (r.ok ? r.json() : { referencias: [] }))
      .then((c) => setRefs(c.referencias));
  }, [imovelId]);
  useEffect(() => {
    fetch(`/api/imoveis/${imovelId}/referencias`)
      .then((r) => (r.ok ? r.json() : { referencias: [] }))
      .then((c) => setRefs(c.referencias));
  }, [imovelId]);

  async function enviar() {
    if (!comodo.trim() || !arquivo) return setMsg("Informe o cômodo e escolha a foto.");
    setEnviando(true);
    const f = new FormData();
    f.append("comodo", comodo.trim());
    f.append("descricao", descricao);
    f.append("ordem", String(refs.length));
    f.append("foto", arquivo);
    const r = await fetch(`/api/imoveis/${imovelId}/referencias`, { method: "POST", body: f });
    const c = await r.json();
    setEnviando(false);
    if (!r.ok) return setMsg(c.error ?? "Falha no envio");
    setComodo("");
    setDescricao("");
    setArquivo(null);
    setMsg(null);
    carregar();
  }

  async function remover(c: string) {
    await fetch(`/api/imoveis/${imovelId}/referencias?comodo=${encodeURIComponent(c)}`, { method: "DELETE" });
    carregar();
  }

  return (
    <fieldset className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <legend className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Fotos de referência da limpeza</legend>
      <p className="text-sm text-muted-foreground">Uma foto por cômodo, do jeito que o hóspede deve encontrar. A diarista fotografa no mesmo ângulo e o QA compara.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {refs.map((r) => (
          <figure key={r.id} className="flex flex-col gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.url && <img src={r.url} alt={r.comodo} className="aspect-[4/3] w-full rounded-md object-cover" />}
            <figcaption className="flex items-start justify-between gap-1 text-xs">
              <span><b>{r.comodo}</b>{r.descricao ? `: ${r.descricao}` : ""}</span>
              <button type="button" onClick={() => remover(r.comodo)} aria-label={`Remover ${r.comodo}`} className="text-muted-foreground hover:text-danger"><Trash2 className="size-3.5" /></button>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-3">
        <Input value={comodo} placeholder="Cômodo (ex.: Quarto 1, Banheiro social)" className="h-11 text-base" onChange={(e) => setComodo(e.target.value)} />
        <Input value={descricao} placeholder="O que precisa aparecer (ex.: cama casal feita, 2 toalhas, kit no banheiro)" className="h-11 text-base" onChange={(e) => setDescricao(e.target.value)} />
        <input type="file" accept="image/*" capture="environment" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} className="text-sm" />
        <Button type="button" variant="outline" onClick={enviar} disabled={enviando}>{enviando ? <Spinner /> : <Plus />} Adicionar referência</Button>
        {msg && <span className="text-sm text-muted-foreground">{msg}</span>}
      </div>
    </fieldset>
  );
}

type Manual = Record<string, string | null | { nome: string; instrucoes: string }[]>;

const SECOES: { titulo: string; campos: { chave: string; rotulo: string; dica?: string; longo?: boolean }[] }[] = [
  {
    titulo: "Chegada",
    campos: [
      { chave: "endereco", rotulo: "Endereço completo", dica: "Rua, número, apartamento, bairro" },
      { chave: "como_chegar", rotulo: "Como chegar", dica: "Referências, entrada do prédio, Uber", longo: true },
      { chave: "checkin_hora", rotulo: "Check-in a partir de", dica: "15:00" },
      { chave: "checkout_hora", rotulo: "Check-out até", dica: "11:00" },
    ],
  },
  {
    titulo: "Acesso",
    campos: [
      { chave: "acesso_instrucoes", rotulo: "Como entrar", dica: "Senha da fechadura, onde está a chave, passo a passo", longo: true },
      { chave: "portaria", rotulo: "Portaria", dica: "Horário, cadastro de hóspede, interfone", longo: true },
      { chave: "garagem", rotulo: "Garagem", dica: "Vaga, controle, regras", longo: true },
    ],
  },
  {
    titulo: "Wifi",
    campos: [
      { chave: "wifi_rede", rotulo: "Nome da rede" },
      { chave: "wifi_senha", rotulo: "Senha" },
    ],
  },
  {
    titulo: "Regras",
    campos: [
      { chave: "regras_condominio", rotulo: "Regras do condomínio", dica: "Piscina, silêncio, visitas, áreas comuns", longo: true },
      { chave: "regras_casa", rotulo: "Regras da casa", dica: "Pets, fumar, festas, número de hóspedes", longo: true },
      { chave: "lixo", rotulo: "Lixo", dica: "Onde descartar, coleta", longo: true },
    ],
  },
  {
    titulo: "Estadia",
    campos: [
      { chave: "enxoval_amenidades", rotulo: "Enxoval e amenidades", dica: "Toalhas, roupa de cama, itens de banho, cozinha", longo: true },
      { chave: "dicas_regiao", rotulo: "Dicas da região", dica: "Mercado, farmácia, restaurantes, praia", longo: true },
      { chave: "emergencia", rotulo: "Emergência", dica: "Contatos do plantão, registro de água e luz, extintor", longo: true },
      { chave: "observacoes", rotulo: "Observações", longo: true },
    ],
  },
];

export default function ManualImovelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [nome, setNome] = useState("");
  const [manual, setManual] = useState<Manual>({});
  const [aparelhos, setAparelhos] = useState<{ nome: string; instrucoes: string }[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/imoveis/${id}/manual`).then(async (r) => {
      const c = await r.json();
      if (r.ok) {
        setNome(c.imovel.nome);
        setManual(c.manual ?? { checkin_hora: "15:00", checkout_hora: "11:00" });
        setAparelhos(c.manual?.aparelhos ?? []);
      } else setMensagem(c.error ?? "Falha ao carregar");
      setCarregando(false);
    });
  }, [id]);

  async function salvar() {
    setSalvando(true);
    setMensagem(null);
    const res = await fetch(`/api/imoveis/${id}/manual`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...manual, aparelhos }),
    });
    const c = await res.json();
    setSalvando(false);
    setMensagem(res.ok ? "Manual salvo." : c.error ?? "Falha ao salvar");
  }

  const valor = (k: string) => (typeof manual[k] === "string" ? (manual[k] as string) : "");

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader
        title={nome ? `Manual · ${nome}` : "Manual"}
        breadcrumb="Manuais"
        actions={
          <Link href="/admin-yield/manuais" className="text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="inline size-4" /> Voltar
          </Link>
        }
      />
      <main className="flex-1 overflow-y-auto px-4 py-4 pb-28 sm:px-6">
        {carregando ? (
          <Spinner />
        ) : (
          <form className="mx-auto flex max-w-2xl flex-col gap-6" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
            {SECOES.map((s) => (
              <fieldset key={s.titulo} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                <legend className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{s.titulo}</legend>
                {s.campos.map((c) => (
                  <label key={c.chave} className="flex flex-col gap-1">
                    <span className="text-sm font-medium text-foreground">{c.rotulo}</span>
                    {c.longo ? (
                      <Textarea value={valor(c.chave)} placeholder={c.dica} rows={3} className="text-base" onChange={(e) => setManual({ ...manual, [c.chave]: e.target.value })} />
                    ) : (
                      <Input value={valor(c.chave)} placeholder={c.dica} className="h-11 text-base" onChange={(e) => setManual({ ...manual, [c.chave]: e.target.value })} />
                    )}
                  </label>
                ))}
              </fieldset>
            ))}

            <fieldset className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
              <legend className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Aparelhos</legend>
              {aparelhos.map((a, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-lg border border-border p-3">
                  <div className="flex gap-2">
                    <Input value={a.nome} placeholder="Ar-condicionado do quarto" className="h-11 text-base" onChange={(e) => setAparelhos(aparelhos.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} />
                    <Button type="button" variant="ghost" size="icon-lg" aria-label="Remover" onClick={() => setAparelhos(aparelhos.filter((_, j) => j !== i))}>
                      <Trash2 />
                    </Button>
                  </div>
                  <Textarea value={a.instrucoes} placeholder="Como usar" rows={2} className="text-base" onChange={(e) => setAparelhos(aparelhos.map((x, j) => (j === i ? { ...x, instrucoes: e.target.value } : x)))} />
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => setAparelhos([...aparelhos, { nome: "", instrucoes: "" }])}>
                <Plus /> Adicionar aparelho
              </Button>
            </fieldset>

            <ReferenciasLimpeza imovelId={id} />

            <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 p-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0">
              <div className="mx-auto flex max-w-2xl items-center gap-3">
                <Button type="submit" size="lg" className="h-12 flex-1 sm:flex-none" disabled={salvando}>
                  {salvando ? <Spinner /> : <Check />} Salvar manual
                </Button>
                {mensagem && <span className="text-sm text-muted-foreground">{mensagem}</span>}
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
