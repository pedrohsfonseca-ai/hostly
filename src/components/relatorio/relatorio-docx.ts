/**
 * Exportador .docx do relatório do proprietário.
 *
 * Porquê existir, já que o PDF é a peça final: o PDF é imutável por
 * construção — é o que o faz parecer bem — e a gestora precisava de margem
 * para reescrever e comentar antes de enviar. Este ficheiro é o escape:
 * abre em Word ou Google Docs, tudo editável.
 *
 * O que se perde face ao PDF, por decisão e não por acidente:
 *   · as bandas de cor a sangrar e os cartões de KPI viram tabelas sombreadas
 *   · o wordmark é texto, não desenho
 *   · o layout é fluxo, portanto as quebras de página mexem quando se edita
 *
 * O que se ganha: tabelas reais (linhas adicionáveis), estilos de parágrafo
 * nomeados (Title/Heading1/Heading2 — reestilizáveis de uma vez) e glifos
 * Unicode que o Helvetica do PDF não tem, como as setas ▲▼ dos deltas.
 *
 * Os números vêm prontos das mesmas funções de owner-data que alimentam o
 * PDF e o ecrã. Nada é recalculado aqui — este ficheiro só desenha.
 */

import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
  convertInchesToTwip,
} from "docx"
import type { RelatorioDocumentProps } from "./relatorio-pdf"
import { computeRelatorioPlataformas } from "@/lib/owner-data"
import { fmt } from "@/lib/format-utils"
import { HEX } from "./relatorio-tokens"

/* ─── Base tipográfica ──────────────────────────────────────────
   Arial porque é a única segura nos dois destinos: é o default do
   Google Docs e está sempre presente no Word. Uma fonte de marca
   obrigaria a embutir o .ttf, e um docx com fonte embutida que o
   Docs não resolve degrada pior do que Arial. Tamanhos em meios-
   pontos (docx): 20 = 10pt.                                      */
const FONT = "Arial"
const PT = (n: number) => n * 2

/* ─── Helpers de parágrafo ─────────────────────────────────────── */

function run(text: string, o: { bold?: boolean; size?: number; color?: string; caps?: boolean; italics?: boolean } = {}) {
  return new TextRun({
    text: o.caps ? text.toUpperCase() : text,
    font: FONT,
    bold: o.bold,
    italics: o.italics,
    size: o.size ?? PT(10),
    color: o.color ?? HEX.texto,
    ...(o.caps ? { characterSpacing: 20 } : {}),
  })
}

function p(
  text: string,
  o: {
    bold?: boolean
    size?: number
    color?: string
    caps?: boolean
    italics?: boolean
    align?: (typeof AlignmentType)[keyof typeof AlignmentType]
    spaceAfter?: number
    spaceBefore?: number
  } = {}
) {
  return new Paragraph({
    alignment: o.align,
    spacing: { after: o.spaceAfter ?? 80, before: o.spaceBefore },
    children: [run(text, o)],
  })
}

/** Título de secção — estilo nomeado, para a gestora reestilizar de uma vez. */
function sectionTitle(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 360, after: 160 },
    border: {
      left: { style: BorderStyle.SINGLE, size: 18, color: HEX.bege, space: 8 },
    },
    children: [run(text, { bold: true, size: PT(13), color: HEX.marrom })],
  })
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] })
}

/* ─── Helpers de tabela ────────────────────────────────────────── */

type Align = "left" | "right" | "center"

interface Col {
  header: string
  /** Percentagem da largura da tabela. A soma das colunas deve dar 100. */
  width: number
  align?: Align
}

const alignOf = (a: Align = "left") =>
  a === "right" ? AlignmentType.RIGHT : a === "center" ? AlignmentType.CENTER : AlignmentType.LEFT

const thinBorder = { style: BorderStyle.SINGLE, size: 1, color: HEX.cinzaClaro }
const cellBorders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder }

function cell(
  content: Paragraph[] | string,
  o: { width?: number; align?: Align; fill?: string; bold?: boolean; color?: string; size?: number } = {}
) {
  const children =
    typeof content === "string"
      ? [
          new Paragraph({
            alignment: alignOf(o.align),
            spacing: { before: 60, after: 60 },
            children: [run(content, { bold: o.bold, color: o.color, size: o.size ?? PT(9) })],
          }),
        ]
      : content

  return new TableCell({
    children,
    borders: cellBorders,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    ...(o.width ? { width: { size: o.width, type: WidthType.PERCENTAGE } } : {}),
    ...(o.fill ? { shading: { type: ShadingType.CLEAR, color: "auto", fill: o.fill } } : {}),
  })
}

/** Tabela de dados com cabeçalho sombreado e zebra — o padrão do relatório. */
function dataTable(
  cols: Col[],
  rows: string[][],
  o: { zebra?: boolean; totalRow?: string[] } = {}
) {
  const zebra = o.zebra ?? true

  const header = new TableRow({
    tableHeader: true, // repete o cabeçalho se a tabela quebrar de página
    children: cols.map((c) =>
      cell(c.header, {
        width: c.width,
        align: c.align,
        fill: HEX.creme,
        bold: true,
        color: HEX.cinza,
        size: PT(7.5),
      })
    ),
  })

  const body = rows.map(
    (r, i) =>
      new TableRow({
        children: r.map((v, j) =>
          cell(v, {
            width: cols[j]?.width,
            align: cols[j]?.align,
            bold: j === 0,
            fill: zebra && i % 2 === 1 ? HEX.creme : undefined,
          })
        ),
      })
  )

  // Linha de fecho: tudo a negrito em marrom sobre creme, para não se
  // confundir com mais um lançamento da lista.
  const total = o.totalRow
    ? [
        new TableRow({
          children: o.totalRow.map((v, j) =>
            cell(v, {
              width: cols[j]?.width,
              align: cols[j]?.align,
              fill: HEX.creme,
              bold: true,
              color: HEX.marrom,
            })
          ),
        }),
      ]
    : []

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: cellBorders,
    rows: [header, ...body, ...total],
  })
}

/** Bloco de cor cheia — substitui as bandas e cartões do PDF. */
function bandTable(children: Paragraph[], fill: string) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: "auto" },
      bottom: { style: BorderStyle.NONE, size: 0, color: "auto" },
      left: { style: BorderStyle.NONE, size: 0, color: "auto" },
      right: { style: BorderStyle.NONE, size: 0, color: "auto" },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "auto" },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: "auto" },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            children,
            shading: { type: ShadingType.CLEAR, color: "auto", fill },
            margins: { top: 400, bottom: 400, left: 400, right: 400 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: "auto" },
              bottom: { style: BorderStyle.NONE, size: 0, color: "auto" },
              left: { style: BorderStyle.NONE, size: 0, color: "auto" },
              right: { style: BorderStyle.NONE, size: 0, color: "auto" },
            },
          }),
        ],
      }),
    ],
  })
}

/** Cartão de KPI: rótulo pequeno + valor grande + delta. */
function kpiCell(
  k: { label: string; value: string; delta?: number | null },
  dark: boolean
) {
  const labelColor = dark ? HEX.begeClaro : HEX.cinza
  const valueColor = dark ? HEX.bege : HEX.marrom

  const children = [
    new Paragraph({
      spacing: { after: 60 },
      children: [run(k.label, { caps: true, size: PT(7.5), color: labelColor })],
    }),
    new Paragraph({
      spacing: { after: k.delta != null ? 40 : 0 },
      children: [run(k.value, { bold: true, size: PT(15), color: valueColor })],
    }),
  ]

  if (k.delta != null) {
    // Word e Google Docs resolvem estes glifos — o Helvetica do PDF não.
    const up = k.delta >= 0
    children.push(
      new Paragraph({
        children: [
          run(`${up ? "▲" : "▼"} ${Math.abs(k.delta)}% vs mês anterior`, {
            size: PT(7.5),
            color: up ? (dark ? "A8C08F" : HEX.sucesso) : dark ? "D58C7A" : HEX.perigo,
          }),
        ],
      })
    )
  }

  return cell(children, { width: 33, fill: dark ? HEX.marrom : HEX.creme })
}

function kpiTable(rows: { label: string; value: string; delta?: number | null }[][], darkFirstRow = true) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: cellBorders,
    rows: rows.map(
      (r, i) => new TableRow({ children: r.map((k) => kpiCell(k, darkFirstRow && i === 0)) })
    ),
  })
}

/* ─── Documento ─────────────────────────────────────────────────── */

export type RelatorioDocxProps = RelatorioDocumentProps

/**
 * O .docx embute a imagem como bytes — ao contrário do PDF, não guarda uma
 * referência a URL. Por isso o lockup é buscado aqui e passado ao ImageRun.
 *
 * Se a busca falhar (offline, 404), devolve null e o chamador cai no
 * wordmark tipográfico: um relatório sem logo ainda serve, um download que
 * rebenta não.
 */
async function carregarLogo(src: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

// Proporção do lockup (643×125) aplicada às alturas usadas no documento.
const LOGO_CAPA = { width: 134, height: 26 };
const LOGO_ASSINATURA = { width: 82, height: 16 };

export async function buildRelatorioDocx(props: RelatorioDocxProps): Promise<Blob> {
  const {
    ownerNome,
    mes,
    mesLabel,
    kpis,
    delta,
    properties,
    dre,
    history,
    nextRepasse,
    upcoming,
    despesas,
    reservas,
    observacoes,
  } = props

  const firstName = ownerNome.split(" ")[0]
  const plataformas = computeRelatorioPlataformas(reservas, properties.map((p) => p.id), mes)
  const taxaPct =
    dre.find((l) => l.tipo === "despesa" && l.item.includes("Taxa"))?.item.match(/\d+%/)?.[0] ??
    `${kpis.taxaGestoraPercent}%`

  const children: (Paragraph | Table)[] = []

  const [logoReverse, logoEscuro] = await Promise.all([
    carregarLogo("/brand/yield-logo-reverse-1600.png"),
    carregarLogo("/brand/yield-logo-1600.png"),
  ]);

  /** Lockup como imagem; se não carregou, wordmark tipográfico equivalente. */
  const marca = (
    data: ArrayBuffer | null,
    dims: { width: number; height: number },
    corTexto: string,
    ptTexto: number
  ) =>
    data
      ? [new ImageRun({ data, transformation: dims, type: "png" })]
      : [
          run("Y", { bold: true, size: PT(ptTexto), color: HEX.bege }),
          run("IELD", { bold: true, size: PT(ptTexto), color: corTexto }),
        ];

  /* ── CAPA ── */
  children.push(
    bandTable(
      [
        new Paragraph({
          spacing: { after: 320 },
          children: marca(logoReverse, LOGO_CAPA, HEX.branco, 20),
        }),
        p("Relatório de Gestão", { bold: true, size: PT(26), color: HEX.branco, spaceAfter: 100 }),
        p(`${mesLabel} — Confidencial`, { size: PT(13), color: HEX.bege, spaceAfter: 0 }),
      ],
      HEX.marrom
    ),
    p("", { spaceAfter: 400 }),
    p("Preparado para", { caps: true, size: PT(8.5), color: HEX.cinza, spaceAfter: 80 }),
    p(ownerNome, { bold: true, size: PT(20), color: HEX.marrom, spaceAfter: 60 }),
    p(`${properties.length} imóve${properties.length !== 1 ? "is" : "l"} sob gestão`, {
      size: PT(11),
      color: HEX.cinza,
      spaceAfter: 400,
    }),
    p(
      "Este relatório é confidencial e destinado exclusivamente ao destinatário. Yield Gestão de Patrimônio Imobiliário.",
      { size: PT(8.5), color: HEX.cinza, italics: true }
    ),
    pageBreak()
  )

  /* ── CARTA ──
     Texto automático, tal como no PDF. É o primeiro sítio que a gestora
     vai querer reescrever — e agora pode. */
  children.push(
    p(`Prezado(a) ${firstName},`, { bold: true, size: PT(12), color: HEX.marrom, spaceAfter: 200 }),
    p(
      `Segue o relatório de gestão referente ao mês de ${mesLabel}. Neste período, os seus imóveis ` +
        `geraram uma receita bruta de ${fmt(kpis.receitaBruta)}, com repasse líquido de ` +
        `${fmt(kpis.repasse)} e ocupação média de ${kpis.avgOccupancy}%.`,
      { spaceAfter: 160 }
    )
  )

  if (kpis.receitaBruta > 0) {
    const d = delta?.receitaDelta
    children.push(
      p(
        d != null && d > 0
          ? `Destaque positivo: a receita cresceu ${d}% em relação ao mês anterior, reflexo do bom desempenho operacional do portfólio.`
          : d != null && d < 0
            ? `A receita apresentou variação de ${d}% em relação ao mês anterior. Continuamos monitorando o portfólio para maximizar o desempenho.`
            : "Continuamos a trabalhar para maximizar a rentabilidade do seu portfólio imobiliário.",
        { spaceAfter: 200 }
      )
    )
  } else {
    children.push(
      p("Este relatório consolida as informações operacionais e financeiras do período.", {
        spaceAfter: 200,
      })
    )
  }

  children.push(
    p("Com os melhores cumprimentos,", { color: HEX.cinza, spaceAfter: 0 }),
    p("Equipa Yield", { bold: true, color: HEX.marrom, spaceAfter: 200 })
  )

  /* ── RESUMO DO PERÍODO ── */
  children.push(
    sectionTitle("Resumo do Período"),
    kpiTable([
      [
        { label: "Receita Bruta", value: fmt(kpis.receitaBruta), delta: delta?.receitaDelta },
        { label: "Repasse Líquido", value: fmt(kpis.repasse), delta: delta?.repasseDelta },
        { label: "Ocupação Média", value: `${kpis.avgOccupancy}%`, delta: delta?.occupancyDelta },
      ],
      [
        { label: "Diária Média (ADR)", value: fmt(kpis.avgADR), delta: delta?.adrDelta },
        { label: "RevPAR", value: fmt(kpis.avgRevPAR) },
        { label: "Noites Ocupadas", value: String(kpis.noitesOcupadas) },
      ],
    ])
  )

  /* ── DESEMPENHO POR IMÓVEL ── */
  children.push(
    pageBreak(),
    sectionTitle("Desempenho por Imóvel"),
    dataTable(
      [
        { header: "Imóvel", width: 30 },
        { header: "Receita", width: 15, align: "right" },
        { header: "Repasse", width: 15, align: "right" },
        { header: "Ocupação", width: 13, align: "right" },
        { header: "ADR", width: 14, align: "right" },
        { header: "Noites", width: 13, align: "right" },
      ],
      properties.map((prop) => [
        prop.bairro ? `${prop.nome} — ${prop.bairro}` : prop.nome,
        fmt(prop.receitaBruta),
        fmt(prop.repasse),
        `${prop.ocupacao}%`,
        fmt(prop.adr),
        String(prop.noitesOcupadas),
      ])
    )
  )

  /* ── PLATAFORMAS ── */
  children.push(sectionTitle("Análise por Plataforma"))
  if (plataformas.length > 0) {
    children.push(
      dataTable(
        [
          { header: "Plataforma", width: 32 },
          { header: "Reservas", width: 17, align: "right" },
          { header: "Noites", width: 17, align: "right" },
          { header: "Receita", width: 19, align: "right" },
          { header: "% Total", width: 15, align: "right" },
        ],
        plataformas.map((pl) => [
          pl.plat,
          String(pl.count),
          String(pl.noites),
          fmt(pl.receita),
          `${pl.pct}%`,
        ])
      )
    )
  } else {
    children.push(
      p("Sem reservas com dados de plataforma para este período.", {
        color: HEX.cinza,
        italics: true,
      })
    )
  }

  /* ── DRE ── */
  children.push(pageBreak(), sectionTitle("Demonstrativo de Resultado"))
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: cellBorders,
      rows: dre.map((line) => {
        const isRepasse = line.tipo === "repasse"
        const isResultado = line.tipo === "resultado"
        const fill = isRepasse ? HEX.marrom : isResultado ? HEX.creme : undefined
        const labelColor = isRepasse ? HEX.branco : isResultado ? HEX.marrom : HEX.texto
        const valueColor = isRepasse
          ? HEX.bege
          : isResultado
            ? HEX.marrom
            : line.valor < 0
              ? HEX.perigo
              : HEX.sucesso

        return new TableRow({
          children: [
            cell(line.item, {
              width: 65,
              fill,
              bold: isRepasse || isResultado,
              color: labelColor,
              size: PT(10),
            }),
            cell(line.valor >= 0 ? fmt(line.valor) : `- ${fmt(Math.abs(line.valor))}`, {
              width: 35,
              align: "right",
              fill,
              bold: true,
              color: valueColor,
              size: PT(10),
            }),
          ],
        })
      }),
    })
  )
  children.push(
    p("", { spaceAfter: 120 }),
    bandTable(
      [
        p(
          `O repasse ao proprietário é calculado a partir da receita bruta, após a dedução das ` +
            `despesas operacionais do imóvel (limpeza, manutenção e despesas fixas como condomínio ` +
            `e internet) e da taxa de gestão da Yield (${taxaPct}).`,
          { size: PT(8.5), color: HEX.marrom, spaceAfter: 0 }
        ),
      ],
      HEX.begeClaro
    )
  )

  /* ── DESPESAS DETALHADAS ── */
  if (despesas.length > 0) {
    children.push(
      pageBreak(),
      sectionTitle("Despesas do Período"),
      dataTable(
        [
          { header: "Data", width: 18 },
          { header: "Descrição", width: 57 },
          { header: "Valor", width: 25, align: "right" },
        ],
        despesas.map((d) => [
          new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "short",
          }),
          d.descricao,
          fmt(d.valor),
        ]),
        { totalRow: ["", "Total", fmt(despesas.reduce((s, d) => s + d.valor, 0))] }
      )
    )
  }

  /* ── PRÓXIMO PERÍODO ── */
  children.push(pageBreak(), sectionTitle("Próximo Período"))

  if (nextRepasse) {
    children.push(
      bandTable(
        [
          p("Próximo Repasse", { caps: true, size: PT(8), color: HEX.begeClaro, spaceAfter: 100 }),
          p(fmt(nextRepasse.valor), { bold: true, size: PT(24), color: HEX.bege, spaceAfter: 60 }),
          p(`Previsto para ${nextRepasse.dataLabel}`, {
            size: PT(9),
            color: HEX.branco,
            spaceAfter: nextRepasse.contaBancaria ? 40 : 0,
          }),
          ...(nextRepasse.contaBancaria
            ? [p(nextRepasse.contaBancaria, { size: PT(9), color: HEX.begeClaro, spaceAfter: 0 })]
            : []),
        ],
        HEX.marrom
      ),
      p("", { spaceAfter: 120 })
    )
  }

  if (upcoming.length > 0) {
    children.push(
      sectionTitle("Próximas Entradas"),
      dataTable(
        [
          { header: "Hóspede", width: 28 },
          { header: "Imóvel", width: 32 },
          { header: "Check-in", width: 16, align: "right" },
          { header: "Noites", width: 12, align: "right" },
          { header: "Valor", width: 12, align: "right" },
        ],
        upcoming.map((r) => [
          r.hospede,
          r.imovelNome,
          r.checkin,
          `${r.noites}n`,
          fmt(r.valor),
        ])
      )
    )
  }

  children.push(
    sectionTitle("Histórico — Últimos 6 Meses"),
    dataTable(
      [
        { header: "Mês", width: 20 },
        { header: "Receita Bruta", width: 22, align: "right" },
        { header: "Repasse", width: 20, align: "right" },
        { header: "Ocupação", width: 19, align: "right" },
        { header: "ADR", width: 19, align: "right" },
      ],
      history.map((h) => [h.mes, fmt(h.bruto), fmt(h.repasse), `${h.ocupacao}%`, fmt(h.adr)])
    )
  )

  /* ── OBSERVAÇÕES ──
     Ao contrário do PDF, a secção entra sempre: num documento cujo propósito
     é ser editado, o título vazio É a âncora onde a gestora escreve. Sem
     texto de exemplo — um placeholder esquecido chegaria ao cliente. */
  children.push(pageBreak(), sectionTitle("Observações e Análise do Período"))
  children.push(p(observacoes?.trim() ? observacoes : "", { spaceAfter: 400 }))

  /* ── ASSINATURA ── */
  children.push(
    p("Elaborado por", { size: PT(9), color: HEX.cinza, spaceBefore: 400, spaceAfter: 60 }),
    new Paragraph({
      spacing: { after: 40 },
      children: marca(logoEscuro, LOGO_ASSINATURA, HEX.marrom, 13),
    }),
    p("Gestão de Patrimônio Imobiliário", { size: PT(8), color: HEX.cinza })
  )

  const doc = new Document({
    title: `Relatório Yield — ${mesLabel}`,
    creator: "Yield Gestão",
    description: "Relatório de Gestão Imobiliária",
    styles: {
      default: {
        document: { run: { font: FONT, size: PT(10), color: HEX.texto } },
        heading1: {
          run: { font: FONT, size: PT(18), bold: true, color: HEX.marrom },
          paragraph: { spacing: { before: 360, after: 160 } },
        },
        heading2: {
          run: { font: FONT, size: PT(13), bold: true, color: HEX.marrom },
          paragraph: { spacing: { before: 360, after: 160 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.8),
              bottom: convertInchesToTwip(0.8),
              left: convertInchesToTwip(0.8),
              right: convertInchesToTwip(0.8),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                border: { top: { style: BorderStyle.SINGLE, size: 1, color: HEX.cinzaClaro, space: 6 } },
                tabStops: [{ type: "right", position: 9500 }],
                children: [
                  run(`Yield · Relatório Confidencial · ${mesLabel}`, {
                    size: PT(7.5),
                    color: HEX.cinza,
                  }),
                  new TextRun({ children: ["\t"], font: FONT }),
                  new TextRun({
                    children: [PageNumber.CURRENT, " / ", PageNumber.TOTAL_PAGES],
                    font: FONT,
                    size: PT(7.5),
                    color: HEX.cinza,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  })

  return Packer.toBlob(doc)
}
