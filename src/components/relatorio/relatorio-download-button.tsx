"use client"

import { PDFDownloadLink } from "@react-pdf/renderer"
import { RelatorioDocument, type RelatorioDocumentProps } from "./relatorio-pdf"
import { Download } from "lucide-react"

interface Props extends RelatorioDocumentProps {
  filename: string
}

export default function RelatorioDownloadButton({ filename, observacoes, ...docProps }: Props) {
  return (
    <PDFDownloadLink
      document={<RelatorioDocument {...docProps} observacoes={observacoes} />}
      fileName={filename}
      style={{ textDecoration: "none" }}
    >
      {({ loading, error }) => {
        if (error) console.error("[PDF] Erro na geração:", error)
        return (
          <span className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer">
            <Download className="h-4 w-4" />
            {loading ? "A gerar PDF…" : error ? "Erro — tentar novamente" : "Download PDF"}
          </span>
        )
      }}
    </PDFDownloadLink>
  )
}
