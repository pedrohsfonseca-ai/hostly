"use client";

/**
 * Preços: regra de cada imóvel (piso, teto, prêmio) e a leitura do mercado
 * vinda do comp set (ocupação por noite, nosso percentil, receita por prédio).
 * As propostas do motor vão para o Cockpit; nada é publicado daqui.
 */
import { useCallback, useEffect, useState } from "react";
import { Play, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/loader";

interface Regra {
  piso: number;
  teto: number;
  tarifa_base: number | null;
  premio_min: number;
  premio_max: number;
  dias_longe: number;
  desconto_max: number;
  minimo_noites: number;
  minimo_noites_perto: number;
  ativo: boolean;
}

interface ImovelPreco {
  id: string;
  nome: string;
  bairro: string;
  diaria: number | null;
  concorrentes: number;
  regra: Regra | null;
}

interface Painel {
  concorrentes: number;
  datas: { data: string; ocupacao: number; amostra: number; mediana: number | null; nossaTarifa: number | null; percentil: number | null }[];
  receitaPassada: { predio: string; anuncios: number; noitesVendidas: number; receitaEstimada: number; diariaMedia: number | null }[];
  receitaFutura: { predio: string; anuncios: number; noitesVendidas: number; receitaEstimada: number; diariaMedia: number | null }[];
}

const reais = (v: number | null) => (v == null ? "-" : `R$ ${Math.round(v).toLocaleString("pt-BR")}`);
const pct = (v: number) => `${Math.round(v * 100)}%`;

function formDaRegra(r: Regra | null, diaria: number | null) {
  return {
    piso: r?.piso?.toString() ?? "",
    teto: r?.teto?.toString() ?? "",
    tarifaBase: r?.tarifa_base?.toString() ?? diaria?.toString() ?? "",
    premioMin: ((r?.premio_min ?? 0.1) * 100).toString(),
    premioMax: ((r?.premio_max ?? 0.2) * 100).toString(),
    diasLonge: (r?.dias_longe ?? 30).toString(),
    descontoMax: ((r?.desconto_max ?? 0.35) * 100).toString(),
    minimoNoites: (r?.minimo_noites ?? 2).toString(),
    minimoNoitesPerto: (r?.minimo_noites_perto ?? 1).toString(),
    ativo: r?.ativo ?? true,
  };
}

function Campo({ rotulo, valor, aoMudar, sufixo }: { rotulo: string; valor: string; aoMudar: (v: string) => void; sufixo?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {rotulo}
      <div className="flex items-center gap-1">
        <Input value={valor} onChange={(e) => aoMudar(e.target.value)} inputMode="decimal" className="h-10" />
        {sufixo && <span className="text-xs">{sufixo}</span>}
      </div>
    </label>
  );
}

function PainelMercado({ imovelId }: { imovelId: string }) {
  const [p, setP] = useState<Painel | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    fetch(`/api/precos/mercado?imovelId=${imovelId}`, { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, c: await r.json() }))
      .then(({ ok, c }) => (ok ? setP(c) : setErro(c.error ?? "Falha ao carregar")));
  }, [imovelId]);
  if (erro) return <p className="text-sm text-destructive">{erro}</p>;
  if (!p) return <Spinner />;
  if (p.datas.length === 0) return <p className="text-sm text-muted-foreground">Sem coleta do comp set ainda. Cadastre concorrentes no Modo Watch e aguarde a coleta diária.</p>;
  const receita = (titulo: string, linhas: Painel["receitaPassada"]) => (
    <div className="flex flex-col gap-1">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</h4>
      {linhas.map((r) => (
        <div key={r.predio} className="flex justify-between text-sm">
          <span>{r.predio} <span className="text-xs text-muted-foreground">({r.anuncios} anúncios, {r.noitesVendidas} noites)</span></span>
          <span className="font-medium">{reais(r.receitaEstimada)}</span>
        </div>
      ))}
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr><th className="text-left">Noite</th><th>Mercado ocupado</th><th>Mediana</th><th>Nossa tarifa</th><th>Percentil</th></tr>
          </thead>
          <tbody>
            {p.datas.map((d) => (
              <tr key={d.data} className="border-t border-border text-center">
                <td className="py-1 text-left">{d.data.slice(8, 10)}/{d.data.slice(5, 7)}</td>
                <td><Badge variant={d.ocupacao >= 0.75 ? "success" : d.ocupacao <= 0.5 ? "warning" : "outline"}>{pct(d.ocupacao)}</Badge> <span className="text-xs text-muted-foreground">({d.amostra})</span></td>
                <td>{reais(d.mediana)}</td>
                <td>{reais(d.nossaTarifa)}</td>
                <td>{d.percentil == null ? "-" : `${Math.round(d.percentil)}º`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {receita("Receita estimada por prédio, últimos 30 dias", p.receitaPassada)}
      {receita("Já vendido por prédio, próximos 30 dias", p.receitaFutura)}
      <p className="text-xs text-muted-foreground">Estimativa: noite que estava à venda e fechou conta como vendida pelo último preço anunciado. Bloqueio do anfitrião também fecha a noite.</p>
    </div>
  );
}

function CartaoImovel({ im, aoSalvar }: { im: ImovelPreco; aoSalvar: () => void }) {
  const [f, setF] = useState(() => formDaRegra(im.regra, im.diaria));
  const [aberto, setAberto] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  async function salvar() {
    setMsg(null);
    const r = await fetch("/api/precos/regras", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imovelId: im.id,
        ativo: f.ativo,
        piso: f.piso,
        teto: f.teto,
        tarifaBase: f.tarifaBase,
        premioMin: Number(f.premioMin) / 100,
        premioMax: Number(f.premioMax) / 100,
        diasLonge: f.diasLonge,
        descontoMax: Number(f.descontoMax) / 100,
        minimoNoites: f.minimoNoites,
        minimoNoitesPerto: f.minimoNoitesPerto,
      }),
    });
    const c = await r.json();
    if (!r.ok) return setMsg(c.error ?? "Falha ao salvar");
    setMsg("Regra salva.");
    aoSalvar();
  }

  async function rodar() {
    setMsg("Rodando o motor...");
    const r = await fetch("/api/cron/precos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imovelId: im.id }) });
    const c = await r.json();
    const res = c.resultados?.[0];
    if (!r.ok) return setMsg(c.error ?? "Falha");
    if (!res) return setMsg("Salve a regra antes de rodar.");
    setMsg(res.erro ? `Erro: ${res.erro}` : res.linhas ? `${res.linhas} noites propostas. Veja no Cockpit.` : "Nenhuma mudança necessária.");
  }

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-foreground">{im.nome}</p>
          <p className="text-xs text-muted-foreground">{im.bairro} · {im.concorrentes} anúncios no comp set</p>
        </div>
        {im.regra ? <Badge variant={im.regra.ativo ? "success" : "secondary"}>{im.regra.ativo ? "Motor ligado" : "Motor pausado"}</Badge> : <Badge variant="warning">Sem regra</Badge>}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Campo rotulo="Piso (nunca abaixo)" valor={f.piso} aoMudar={set("piso")} sufixo="R$" />
        <Campo rotulo="Teto" valor={f.teto} aoMudar={set("teto")} sufixo="R$" />
        <Campo rotulo="Tarifa base (sem dados)" valor={f.tarifaBase} aoMudar={set("tarifaBase")} sufixo="R$" />
        <Campo rotulo="Prêmio mínimo" valor={f.premioMin} aoMudar={set("premioMin")} sufixo="%" />
        <Campo rotulo="Prêmio máximo" valor={f.premioMax} aoMudar={set("premioMax")} sufixo="%" />
        <Campo rotulo="Longe da data a partir de" valor={f.diasLonge} aoMudar={set("diasLonge")} sufixo="dias" />
        <Campo rotulo="Desconto máximo perto" valor={f.descontoMax} aoMudar={set("descontoMax")} sufixo="%" />
        <Campo rotulo="Estadia mínima" valor={f.minimoNoites} aoMudar={set("minimoNoites")} sufixo="noites" />
        <Campo rotulo="Estadia mínima na última semana" valor={f.minimoNoitesPerto} aoMudar={set("minimoNoitesPerto")} sufixo="noites" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.ativo} onChange={(e) => setF({ ...f, ativo: e.target.checked })} /> Motor ligado para este imóvel
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={salvar}>Salvar regra</Button>
        <Button variant="outline" onClick={rodar} disabled={!im.regra}><Play /> Propor tarifas agora</Button>
        <Button variant="ghost" onClick={() => setAberto(!aberto)}>{aberto ? <ChevronUp /> : <ChevronDown />} Mercado</Button>
        {msg && <span className="text-sm text-muted-foreground">{msg}</span>}
      </div>
      {aberto && <PainelMercado imovelId={im.id} />}
    </article>
  );
}

export default function PrecosPage() {
  const [imoveis, setImoveis] = useState<ImovelPreco[] | null>(null);
  const carregar = useCallback(() => {
    return fetch("/api/precos/regras", { cache: "no-store" })
      .then((r) => r.json())
      .then((c) => setImoveis(c.imoveis ?? []));
  }, []);
  useEffect(() => {
    fetch("/api/precos/regras", { cache: "no-store" })
      .then((r) => r.json())
      .then((c) => setImoveis(c.imoveis ?? []));
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader
        title="Preços"
        breadcrumb="Receita"
        description="Regra por imóvel e leitura do comp set. As propostas do motor chegam no Cockpit para aprovar."
        actions={<Button variant="outline" size="icon" onClick={carregar} aria-label="Atualizar"><RefreshCw /></Button>}
      />
      <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {!imoveis && <Spinner />}
          {imoveis?.map((im) => <CartaoImovel key={`${im.id}-${im.regra?.piso ?? "nova"}`} im={im} aoSalvar={carregar} />)}
        </div>
      </main>
    </div>
  );
}
