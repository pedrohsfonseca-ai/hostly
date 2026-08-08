"use client"

import { useState } from "react"
import { pdf } from "@react-pdf/renderer"
import { RelatorioDocument, type RelatorioDocumentProps } from "./relatorio-pdf"
import { Download, FileText, Loader2 } from "lucide-react"

interface Props extends RelatorioDocumentProps {
  /** Nome do ficheiro SEM extensão — cada formato acrescenta a sua. */
  filename: string
}

type Formato = "pdf" | "docx"

/** Dispara o download de um Blob sem deixar o object URL pendurado. */
function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** Aceita nomes legados que já vinham com `.pdf` colado. */
function baseName(filename: string) {
  return filename.replace(/\.(pdf|docx)$/i, "")
}

export default function RelatorioDownloadButton({ filename, observacoes, ...docProps }: Props) {
  const [loading, setLoading] = useState<Formato | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function handle(formato: Formato) {
    setLoading(formato)
    setErro(null)
    try {
      const base = baseName(filename)
      if (formato === "pdf") {
        const blob = await pdf(
          <RelatorioDocument {...docProps} observacoes={observacoes} />
        ).toBlob()
        saveBlob(blob, `${base}.pdf`)
      } else {
        // Import dinâmico: o `docx` (~500 kB) só desce quando alguém exporta
        // para Word, e não pesa no chunk de quem só quer o PDF.
        const { buildRelatorioDocx } = await import("./relatorio-docx")
        const blob = await buildRelatorioDocx({ ...docProps, observacoes })
        saveBlob(blob, `${base}.docx`)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`[${formato.toUpperCase()}] Erro:`, err)
      setErro(msg)
    } finally {
      setLoading(null)
    }
  }

  const busy = loading !== null

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-2">
        <button
          onClick={() => handle("pdf")}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
        >
          {loading === "pdf"
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <Download className="h-4 w-4" />
          }
          {loading === "pdf" ? "A gerar PDF…" : "Download PDF"}
        </button>

        {/* O .docx é a via editável: abre em Word ou Google Docs para a
            gestora reescrever e comentar antes de enviar ao cliente. */}
        <button
          onClick={() => handle("docx")}
          disabled={busy}
          title="Versão editável — abre em Word ou Google Docs"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60 transition-colors"
        >
          {loading === "docx"
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <FileText className="h-4 w-4" strokeWidth={1.5} />
          }
          {loading === "docx" ? "A gerar Word…" : "Word (.docx)"}
        </button>
      </div>

      {erro && (
        <p className="text-[11px] text-destructive max-w-[260px] leading-snug">
          Erro: {erro}
        </p>
      )}
    </div>
  )
}
