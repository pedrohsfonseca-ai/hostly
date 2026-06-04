"use client"

import { useState } from "react"
import { pdf } from "@react-pdf/renderer"
import { RelatorioDocument, type RelatorioDocumentProps } from "./relatorio-pdf"
import { Download, Loader2 } from "lucide-react"

interface Props extends RelatorioDocumentProps {
  filename: string
}

export default function RelatorioDownloadButton({ filename, observacoes, ...docProps }: Props) {
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleClick() {
    setLoading(true)
    setErro(null)
    try {
      const blob = await pdf(
        <RelatorioDocument {...docProps} observacoes={observacoes} />
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error("[PDF] Erro:", err)
      setErro(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        onClick={handleClick}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
      >
        {loading
          ? <Loader2 className="h-4 w-4 animate-spin" />
          : <Download className="h-4 w-4" />
        }
        {loading ? "A gerar PDF…" : "Download PDF"}
      </button>
      {erro && (
        <p className="text-[11px] text-destructive max-w-[260px] leading-snug">
          Erro: {erro}
        </p>
      )}
    </div>
  )
}
