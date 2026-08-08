# Preview do redesign

Guia temporário para revisar as telas. Apague este arquivo quando terminar.

## 1. Subir o servidor

```bash
npm run dev
```

Abre em `http://localhost:3000`.

## 2. Entrar sem lembrar a senha

A sessão é apenas um registro no `localStorage` — não há cookie nem token de
servidor. Para entrar nos dois painéis, abra `http://localhost:3000` no
navegador, abra o console (⌥⌘I no Mac → aba *Console*) e cole:

```js
localStorage.setItem("hostly_owner_id", "{\"id\":\"d57fe218-bbc1-4b90-935e-c52159d3cfd9\",\"nome\":\"Daniel Hortiz\",\"email\":\"danielhortiz@gmail.com\",\"telefone\":\"83991161211\",\"taxaGestora\":10,\"contaBancaria\":\"\",\"avatar\":\"\",\"imoveisIds\":[\"c70e4734-46e0-4a6e-a22e-b11e34b6ade0\",\"7ecc5f40-9164-448f-8197-78e0932e191f\"]}");
localStorage.setItem("hostly_owner_expiry", String(Date.now() + 7 * 864e5));
localStorage.setItem("hostly_admin", "{\"id\":\"4ca578d2-bba9-471b-9c5a-23516a5d8ed3\",\"nome\":\"Pedro Fonseca\",\"email\":\"pedrohsfonseca@gmail.com\"}");
location.reload();
```

Isso é um atalho de desenvolvimento — vale só nesta máquina, neste navegador.
Para sair, rode `localStorage.clear()` no mesmo console.

## 3. Números na tela

`repasses_mensais` é derivada de reservas e despesas, e o banco não tem
histórico — sem isso, toda tela financeira renderiza R$ 0. O `.env.local`
está com:

```
NEXT_PUBLIC_DEMO_DATA=1
```

Isso gera reservas e despesas fictícias **em memória**, sobre os seus imóveis
reais (ver `src/lib/demo-data.ts`). Nada é escrito no Supabase. Remova a linha
para ver o app com os dados verdadeiros.

## 4. Roteiro sugerido

Comece pela landing para calibrar o olho, e compare.

### Referência
- `/` — a landing (fora do escopo, é a régua de qualidade)

### Painel do proprietário — peça editorial, light-only
| Rota | O que olhar |
|---|---|
| `/area-do-proprietario/login` | coluna de marca em marrom, serif, botão de 48px |
| `/area-do-proprietario` | topo dominante em marrom com **um** número, filete no lugar de 4 caixas, seções com régua e fundo alternado |
| `/area-do-proprietario/financeiro` | virou extrato: DRE com a linha de repasse invertida, livro-razão, histórico com status |
| `/area-do-proprietario/relatorio/2026-07` | capa editorial, Imprimir e Download PDF (não existiam), DRE do documento |
| `/area-do-proprietario/imoveis` | totalizador de carteira + cards 4:3 |
| `/area-do-proprietario/imoveis/[id]` | ficha de ativo, gráfico grande, calendário de bloqueio |
| `/area-do-proprietario/documentos` | arquivo de relatórios dos últimos meses |

### Painel do gestor — ferramenta densa, dark disponível
| Rota | O que olhar |
|---|---|
| `/admin-yield/login` | sóbrio, sem coluna editorial |
| `/admin-yield` | KPIs em filete, sem sparkline fabricada |
| `/admin-yield/financeiro` | 3 abas, KPIs unificados, "Receita por Imóvel" só uma vez |
| `/admin-yield/proprietarios` | KPIs sem ícone em caixinha, calendário, extrato |
| `/admin-yield/imoveis` | barra de resumo em filete, badges quentes |
| `/admin-yield/reservas` | lista / kanban / calendário |
| `/admin-yield/operacional` | estados vazios unificados |
| `/admin-yield/configuracoes` | ícones soltos, botões do design system |
| `/admin-yield/mensagens` | mantida como estava |

Teste o **dark mode** no menu do avatar do admin (canto inferior esquerdo).
Ele não existe no painel do proprietário — é decisão de produto.

`/admin-yield/integracoes` foi removida: retorna 404.

## 5. Impressão e PDF

- Em `/area-do-proprietario/relatorio/2026-07`: **Imprimir** → ⌘P para conferir o A4.
- **Download PDF** gera o arquivo via `@react-pdf/renderer` (caminho
  independente do HTML, ainda em Helvetica).
- Em `/admin-yield/proprietarios`: **Ver Relatório** abre o print view da gestora,
  com o campo de observações do mês.

## 6. Voltar atrás

Nada foi commitado. Para descartar tudo:

```bash
git checkout . && git clean -fd
```
