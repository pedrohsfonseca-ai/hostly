import type { Metadata } from "next";
import LegalPage from "@/components/marketing/LegalPage";
import { CONTACT_EMAIL, CITY } from "@/components/marketing/data";

/**
 * RASCUNHO — precisa de revisão jurídica antes de valer como termo.
 * Os campos entre colchetes devem ser preenchidos com os dados reais da
 * empresa. Estes termos cobrem o uso do SITE; o contrato de gestão do
 * imóvel é instrumento separado.
 */

export const metadata: Metadata = {
  title: "Termos de Uso — Yield",
  description:
    "Condições de uso do site da Yield Gestão de Temporada.",
  robots: { index: true, follow: true },
};

export default function Termos() {
  return (
    <LegalPage titulo="Termos de Uso" atualizadoEm="fevereiro de 2026">
      <p>
        Estes termos regem o uso deste site, mantido por [Razão social], CNPJ
        [CNPJ], com sede em {CITY}. Ao navegar, você concorda com as condições
        abaixo.
      </p>

      <h2>O que este site é</h2>
      <p>
        Este site apresenta os serviços de gestão de imóveis de temporada da
        Yield e serve como canal de contato para proprietários interessados. É
        material informativo e publicitário — não constitui proposta
        vinculante nem contrato.
      </p>

      <h2>Sobre os números apresentados</h2>
      <p>
        Os valores de receita, ocupação e avaliação exibidos servem para
        ilustrar o potencial do serviço. Resultados dependem de
        características do imóvel, localização, sazonalidade, condições de
        mercado e do próprio comportamento da demanda — e por isso variam de
        caso a caso. Nenhum número aqui deve ser lido como garantia de
        rendimento.
      </p>

      <h2>Contratação</h2>
      <p>
        A prestação do serviço de gestão só se formaliza mediante contrato
        próprio, assinado entre as partes, no qual constam escopo, prazos,
        remuneração e responsabilidades. Nada neste site substitui esse
        instrumento.
      </p>

      <h2>Propriedade intelectual</h2>
      <p>
        Marca, textos, identidade visual e demais elementos deste site
        pertencem à Yield ou a terceiros que licenciaram seu uso. É vedada a
        reprodução sem autorização prévia por escrito.
      </p>

      <h2>Links e serviços de terceiros</h2>
      <p>
        O site direciona para serviços externos, como WhatsApp e redes
        sociais. Não controlamos o conteúdo nem as políticas dessas
        plataformas, e o uso delas se sujeita aos termos de cada uma.
      </p>

      <h2>Limitação de responsabilidade</h2>
      <p>
        Empregamos esforços razoáveis para manter as informações corretas e o
        site disponível, mas não garantimos funcionamento ininterrupto nem
        ausência de erros. Não respondemos por decisões tomadas exclusivamente
        com base no conteúdo aqui publicado, sem a análise individual que
        oferecemos no diagnóstico.
      </p>

      <h2>Privacidade</h2>
      <p>
        O tratamento de dados pessoais está descrito na nossa{" "}
        <a href="/politica-de-privacidade">Política de Privacidade</a>.
      </p>

      <h2>Alterações</h2>
      <p>
        Estes termos podem ser atualizados a qualquer momento. A data no topo
        indica a versão vigente.
      </p>

      <h2>Foro</h2>
      <p>
        Aplica-se a legislação brasileira. Fica eleito o foro da comarca de
        João Pessoa/PB para dirimir controvérsias, salvo hipótese legal
        diversa.
      </p>

      <h2>Contato</h2>
      <p>
        Dúvidas sobre estes termos:{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
