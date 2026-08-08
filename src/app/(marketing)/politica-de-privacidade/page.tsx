import type { Metadata } from "next";
import LegalPage from "@/components/marketing/LegalPage";
import { CONTACT_EMAIL, CITY } from "@/components/marketing/data";

/**
 * RASCUNHO — precisa de revisão jurídica antes de valer como política.
 * Os campos entre colchetes devem ser preenchidos com os dados reais da
 * empresa (razão social, CNPJ, endereço, encarregado de dados).
 */

export const metadata: Metadata = {
  title: "Política de Privacidade — Yield",
  description:
    "Como a Yield coleta, usa e protege os dados pessoais de quem visita o site e solicita diagnóstico.",
  robots: { index: true, follow: true },
};

export default function PoliticaDePrivacidade() {
  return (
    <LegalPage titulo="Política de Privacidade" atualizadoEm="fevereiro de 2026">
      <p>
        Esta política explica como a Yield Gestão de Temporada trata os dados
        pessoais de quem visita este site, em conformidade com a Lei Geral de
        Proteção de Dados (Lei nº 13.709/2018).
      </p>

      <h2>Quem é o controlador dos dados</h2>
      <p>
        [Razão social], inscrita no CNPJ sob o nº [CNPJ], com sede em {CITY}.
        Para qualquer solicitação relacionada aos seus dados, escreva para{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Quais dados coletamos</h2>
      <p>
        <strong>Dados que você nos fornece.</strong> Quando você entra em
        contato por WhatsApp, e-mail ou telefone, ou preenche um formulário
        neste site, coletamos as informações que você escolhe enviar — em
        geral nome, telefone e dados sobre o imóvel que deseja colocar em
        gestão.
      </p>
      <p>
        <strong>Dados coletados automaticamente.</strong> Ao navegar,
        registramos informações técnicas como endereço IP, tipo de
        dispositivo, navegador, páginas visitadas e origem do acesso. Esses
        dados vêm de cookies e tecnologias semelhantes.
      </p>

      <h2>Cookies e tecnologias de rastreamento</h2>
      <p>
        Este site utiliza o Meta Pixel, da Meta Platforms, Inc., para medir o
        desempenho de campanhas publicitárias, entender como os visitantes
        chegam até nós e exibir anúncios relevantes em plataformas como
        Facebook e Instagram. O Pixel pode registrar sua interação com a
        página e associá-la à sua conta nessas plataformas.
      </p>
      <p>
        Você pode gerenciar suas preferências de anúncios diretamente nas
        configurações da sua conta Meta, e bloquear cookies pelas
        configurações do seu navegador. Bloquear cookies não impede o uso do
        site.
      </p>

      <h2>Para que usamos os dados</h2>
      <ul>
        <li>Responder a solicitações de contato e diagnóstico de imóvel</li>
        <li>Elaborar propostas comerciais e executar o contrato de gestão</li>
        <li>Medir e otimizar campanhas de publicidade</li>
        <li>Cumprir obrigações legais e regulatórias</li>
      </ul>

      <h2>Base legal</h2>
      <p>
        Tratamos seus dados com fundamento no consentimento, na execução de
        contrato ou de procedimentos preliminares a ele, no cumprimento de
        obrigação legal e no legítimo interesse — conforme o caso, nos termos
        dos artigos 7º e 10 da LGPD.
      </p>

      <h2>Com quem compartilhamos</h2>
      <p>
        Não vendemos dados pessoais. Compartilhamos informações apenas com
        prestadores que viabilizam nossa operação — hospedagem, plataformas de
        anúncio, ferramentas de atendimento e sistemas de gestão — e sempre
        na medida necessária. Também podemos compartilhar dados quando exigido
        por lei ou ordem judicial.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Mantemos os dados pelo tempo necessário para as finalidades acima ou
        para cumprir obrigações legais. Encerrado esse período, os dados são
        eliminados ou anonimizados.
      </p>

      <h2>Seus direitos</h2>
      <p>
        A LGPD garante a você o direito de confirmar a existência de
        tratamento, acessar seus dados, corrigir dados incompletos ou
        desatualizados, solicitar anonimização ou eliminação, revogar
        consentimento e se opor a tratamentos realizados com base em legítimo
        interesse. Para exercer qualquer um deles, escreva para{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Segurança</h2>
      <p>
        Adotamos medidas técnicas e administrativas para proteger os dados
        contra acesso não autorizado, perda ou alteração indevida. Nenhum
        sistema é totalmente imune a incidentes; caso ocorra algum que possa
        gerar risco relevante, comunicaremos você e a Autoridade Nacional de
        Proteção de Dados conforme a lei exige.
      </p>

      <h2>Alterações desta política</h2>
      <p>
        Podemos atualizar este documento a qualquer momento. A data no topo
        indica a versão vigente. Mudanças relevantes serão comunicadas pelos
        canais de contato que você tiver nos fornecido.
      </p>
    </LegalPage>
  );
}
