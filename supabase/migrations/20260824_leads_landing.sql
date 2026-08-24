-- Leads capturados pelo formulário da landing (tráfego pago).
--
-- RLS fica LIGADA e SEM POLICY de propósito: a service_role ignora RLS, e é
-- só ela que a rota /api/leads usa. Assim a anon key — que é pública e vai
-- no bundle do browser — não consegue ler nem escrever nada aqui, mesmo que
-- alguém a extraia. O time comercial acessa pelo Table Editor do Supabase,
-- que também opera com service_role.

create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  criado_em     timestamptz not null default now(),

  -- dados do formulário
  nome          text not null,
  email         text not null,
  telefone      text not null,
  perfil        text not null
                check (perfil in ('ja_tenho_no_airbnb', 'imovel_parado', 'quero_investir')),

  -- de onde veio o clique: qual CTA abriu o popup
  origem        text,

  -- atribuição de campanha
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  utm_content   text,
  utm_term      text,
  fbclid        text,

  -- acompanhamento do time comercial
  status        text not null default 'novo'
                check (status in ('novo', 'em_contato', 'qualificado', 'ganho', 'perdido')),
  observacoes   text
);

alter table public.leads enable row level security;

-- a lista é sempre lida do mais recente para o mais antigo
create index if not exists leads_criado_em_idx on public.leads (criado_em desc);
-- o time filtra por status ao trabalhar a fila
create index if not exists leads_status_idx on public.leads (status);

comment on table  public.leads          is 'Leads do formulário da landing. Escrita apenas via service_role em /api/leads.';
comment on column public.leads.origem   is 'CTA que abriu o popup — ex.: hero, resultados, faq, fab_mobile.';
comment on column public.leads.perfil   is 'Autodeclarado no formulário.';
comment on column public.leads.status   is 'Fluxo comercial. Começa em novo.';
