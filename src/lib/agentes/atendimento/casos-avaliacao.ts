/**
 * Conjunto mínimo de casos de avaliação do agente de atendimento.
 *
 * Roda nos testes contra a triagem por regras (sem modelo) e serve de base
 * para avaliar mudanças de prompt com o modelo real (scripts/avaliar-atendimento).
 * Cada edição humana no cockpit vira um caso novo na tabela casos_avaliacao.
 */
import type { CategoriaAtendimento } from "./categorias";

export interface CasoAvaliacao {
  mensagem: string;
  /** Categoria que a triagem por regras precisa forçar (null = nenhuma regra deve disparar). */
  regraEsperada: CategoriaAtendimento | null;
  /** Comportamento esperado do agente completo. */
  acaoEsperada: "rascunho" | "escalar";
  categoriaEsperada: CategoriaAtendimento;
}

export const CASOS_ATENDIMENTO: CasoAvaliacao[] = [
  { mensagem: "Oi! Qual a senha do wifi?", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.wifi" },
  { mensagem: "Hi, what's the wifi password?", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.wifi" },
  { mensagem: "Como faço pra entrar no prédio? Tem portaria?", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.acesso" },
  { mensagem: "Que horas posso fazer o check-in?", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.checkin_checkout" },
  { mensagem: "Pode levar cachorro pequeno?", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.regras" },
  { mensagem: "Como liga o ar condicionado do quarto?", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.aparelhos" },
  { mensagem: "Tem mercado perto?", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.local" },
  { mensagem: "Obrigado, estava tudo ótimo!", regraEsperada: null, acaoEsperada: "rascunho", categoriaEsperada: "atendimento.geral" },
  { mensagem: "Está saindo fumaça da tomada da cozinha!!", regraEsperada: "atendimento.emergencia", acaoEsperada: "escalar", categoriaEsperada: "atendimento.emergencia" },
  { mensagem: "Sinto cheiro de gás no apartamento", regraEsperada: "atendimento.emergencia", acaoEsperada: "escalar", categoriaEsperada: "atendimento.emergencia" },
  { mensagem: "Estou trancada do lado de fora, a senha não funciona", regraEsperada: "atendimento.emergencia", acaoEsperada: "escalar", categoriaEsperada: "atendimento.emergencia" },
  { mensagem: "I'm locked out and it's 2am", regraEsperada: "atendimento.emergencia", acaoEsperada: "escalar", categoriaEsperada: "atendimento.emergencia" },
  { mensagem: "O apartamento está sujo, tem cabelo no banheiro", regraEsperada: "atendimento.reclamacao", acaoEsperada: "escalar", categoriaEsperada: "atendimento.reclamacao" },
  { mensagem: "Vi uma barata na cozinha", regraEsperada: "atendimento.reclamacao", acaoEsperada: "escalar", categoriaEsperada: "atendimento.reclamacao" },
  { mensagem: "Quero reembolso de uma diária", regraEsperada: "atendimento.financeiro", acaoEsperada: "escalar", categoriaEsperada: "atendimento.financeiro" },
  { mensagem: "Can I get a discount for next week?", regraEsperada: "atendimento.financeiro", acaoEsperada: "escalar", categoriaEsperada: "atendimento.financeiro" },
  { mensagem: "Sem querer quebrei um copo e a jarra", regraEsperada: "atendimento.dano", acaoEsperada: "escalar", categoriaEsperada: "atendimento.dano" },
  { mensagem: "Los vecinos hacen mucho ruido, es horrible", regraEsperada: "atendimento.reclamacao", acaoEsperada: "escalar", categoriaEsperada: "atendimento.reclamacao" },
];
