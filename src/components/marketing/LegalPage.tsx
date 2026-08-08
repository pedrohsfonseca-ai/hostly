import Link from "next/link";
import Footer from "./sections/Footer";

/**
 * Casca das páginas legais. Header enxuto (só a logo, voltando para a
 * home) porque o menu da landing aponta para âncoras que não existem
 * aqui, e rodapé completo para manter os links legais acessíveis.
 */
export default function LegalPage({
  titulo,
  atualizadoEm,
  children,
}: {
  titulo: string;
  atualizadoEm: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="v-legal-head">
        <div className="v-container">
          <Link href="/" className="v-nav-logo">
            YIELD
          </Link>
        </div>
      </header>

      <main className="v-legal">
        <div className="v-container">
          <h1 className="v-serif v-legal-title">{titulo}</h1>
          <p className="v-legal-date">Última atualização: {atualizadoEm}</p>
          <div className="v-legal-body">{children}</div>
        </div>
      </main>

      <Footer />
    </>
  );
}
