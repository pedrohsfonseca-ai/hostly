"use client"

import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
  Font,
} from "@react-pdf/renderer"
import type {
  computeOwnerKPIs,
  computeOwnerDRE,
  computeOwnerPropertyBreakdown,
  computeOwnerNextRepasse,
  computeOwnerUpcomingReservations,
  computeOwnerHistory,
} from "@/lib/owner-data"
import type { DespesaOwnerRow, ReservaRow } from "@/lib/queries"

type KPIs = ReturnType<typeof computeOwnerKPIs>
type DRELine = ReturnType<typeof computeOwnerDRE>[number]
type PropertyBreakdown = ReturnType<typeof computeOwnerPropertyBreakdown>[number]
type NextRepasse = ReturnType<typeof computeOwnerNextRepasse>
type UpcomingReservation = ReturnType<typeof computeOwnerUpcomingReservations>[number]
type HistoryEntry = ReturnType<typeof computeOwnerHistory>[number]

/* ─── Fonts ─────────────────────────────────────────────────── */

// react-pdf suporta TTF/OTF/WOFF — NÃO suporta WOFF2
// jsDelivr serve GitHub content com CORS aberto (Access-Control-Allow-Origin: *)
Font.register({
  family: "Montserrat",
  fonts: [
    {
      src: "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/montserrat/static/Montserrat-Regular.ttf",
      fontWeight: 400,
    },
    {
      src: "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/montserrat/static/Montserrat-SemiBold.ttf",
      fontWeight: 600,
    },
    {
      src: "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/montserrat/static/Montserrat-Bold.ttf",
      fontWeight: 700,
    },
  ],
})

/* ─── Palette ────────────────────────────────────────────────── */

const C = {
  marrom: "#453021",
  bege: "#DBAB87",
  begeClaro: "#F4E1D2",
  creme: "#FAF6F1",
  cinza: "#7A6A5D",
  cinzaClaro: "#E9DDD2",
  branco: "#FFFFFF",
  sucesso: "#6F8A5B",
  perigo: "#A65B4B",
  texto: "#2B1D15",
}

/* ─── Helpers ────────────────────────────────────────────────── */

function fmt(v: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(v)
}

/* ─── Styles ─────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  page: {
    fontFamily: "Montserrat",
    fontSize: 10,
    color: C.texto,
    backgroundColor: C.branco,
    padding: 40,
    paddingBottom: 56,
  },
  sectionHeaderContainer: {
    borderLeftWidth: 3,
    borderLeftColor: C.bege,
    paddingLeft: 8,
    marginBottom: 12,
  },
  sectionHeaderText: {
    fontSize: 11,
    fontWeight: 600,
    color: C.marrom,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: C.creme,
    padding: 8,
    paddingLeft: 12,
    paddingRight: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.cinzaClaro,
  },
  tableHeaderCell: {
    fontSize: 7,
    fontWeight: 600,
    color: C.cinza,
    textTransform: "uppercase",
  },
})

/* ─── Sub-components ─────────────────────────────────────────── */

function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.sectionHeaderContainer}>
      <Text style={styles.sectionHeaderText}>{title}</Text>
    </View>
  )
}

function KPICard(
  { label, value, delta }: { label: string; value: string; delta: number | null | undefined },
  idx: number
) {
  const bg = idx < 3 ? C.marrom : C.creme
  const labelColor = idx < 3 ? "rgba(255,255,255,0.65)" : C.cinza
  return (
    <View
      key={label}
      style={{
        flex: 1,
        backgroundColor: bg,
        borderRadius: 4,
        padding: 14,
      }}
    >
      <Text
        style={{
          fontSize: 8,
          color: labelColor,
          marginBottom: 6,
          textTransform: "uppercase",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: 16,
          fontWeight: 700,
          color: idx < 3 ? C.bege : C.marrom,
          marginBottom: 4,
        }}
      >
        {value}
      </Text>
      {delta != null && (
        <Text
          style={{
            fontSize: 8,
            color:
              delta >= 0
                ? idx < 3
                  ? "#A8C08F"
                  : C.sucesso
                : idx < 3
                ? "#D58C7A"
                : C.perigo,
          }}
        >
          {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}% vs mês anterior
        </Text>
      )}
    </View>
  )
}

/* ─── Types ──────────────────────────────────────────────────── */

export interface RelatorioDocumentProps {
  ownerNome: string
  mes: string
  mesLabel: string
  kpis: KPIs
  delta: {
    receitaDelta: number | null
    repasseDelta: number | null
    occupancyDelta: number
    adrDelta: number | null
  } | null
  properties: PropertyBreakdown[]
  dre: DRELine[]
  history: HistoryEntry[]
  nextRepasse: NextRepasse
  upcoming: UpcomingReservation[]
  despesas: DespesaOwnerRow[]
  reservas: ReservaRow[]
  observacoes?: string
}

/* ─── Main Document ──────────────────────────────────────────── */

export function RelatorioDocument({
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
}: RelatorioDocumentProps) {
  /* Platform analysis */
  const mesReservas = reservas.filter(
    (r) =>
      properties.some((p) => p.id === r.imovelId) &&
      r.checkin.startsWith(mes) &&
      r.status !== "cancelada" &&
      r.tipo !== "bloqueio"
  )
  const platforms = ["Airbnb", "Booking", "Direto"]
  const totalReceita = mesReservas.reduce((s, r) => s + r.valor, 0)
  const platformData = platforms
    .map((plat) => {
      const platRes = mesReservas.filter((r) => r.plataforma === plat)
      const receita = platRes.reduce((s, r) => s + r.valor, 0)
      const noites = platRes.reduce((s, r) => {
        const diff = Math.round(
          (new Date(r.checkout + "T12:00:00").getTime() -
            new Date(r.checkin + "T12:00:00").getTime()) /
            86400000
        )
        return s + Math.max(0, diff)
      }, 0)
      return {
        plat,
        count: platRes.length,
        receita,
        noites,
        pct: totalReceita > 0 ? Math.round((receita / totalReceita) * 100) : 0,
      }
    })
    .filter((p) => p.count > 0)

  /* Fixed footer */
  const footer = (
    <View
      fixed
      style={{
        position: "absolute",
        bottom: 20,
        left: 40,
        right: 40,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderTopWidth: 1,
        borderTopColor: C.cinzaClaro,
        paddingTop: 8,
      }}
    >
      <Text style={{ fontSize: 7, color: C.cinza }}>
        Valora · Relatório Confidencial · {mesLabel}
      </Text>
      <Text
        style={{ fontSize: 7, color: C.cinza }}
        render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
      />
    </View>
  )

  /* ── DRE taxa text extraction ── */
  const taxaLine = dre.find((l) => l.tipo === "despesa" && l.item.includes("Taxa"))
  const taxaPct = taxaLine?.item?.match(/\d+%/)?.[0] ?? `${kpis.taxaGestoraPercent}%`

  return (
    <Document
      title={`Relatório Valora — ${mesLabel}`}
      author="Valora Gestão"
      subject="Relatório de Gestão Imobiliária"
    >
      {/* ═══════════════════════════════════════════════════════
          PAGE 1 — CAPA
      ═══════════════════════════════════════════════════════ */}
      <Page style={{ fontFamily: "Montserrat", padding: 0 }}>
        {/* Top band */}
        <View
          style={{
            backgroundColor: C.marrom,
            padding: 50,
            paddingBottom: 60,
          }}
        >
          {/* Wordmark tipográfico — evita dependência de imagem externa */}
          <View style={{ marginBottom: 30, flexDirection: "row", alignItems: "baseline" }}>
            <Text style={{ fontSize: 22, fontWeight: 700, color: C.bege, letterSpacing: 3 }}>V</Text>
            <Text style={{ fontSize: 22, fontWeight: 700, color: C.branco, letterSpacing: 3 }}>ALORA</Text>
          </View>
          <Text
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: C.branco,
              marginBottom: 6,
            }}
          >
            Relatório de Gestão
          </Text>
          <Text style={{ fontSize: 14, color: C.bege, fontWeight: 400 }}>
            {mesLabel} — Confidencial
          </Text>
        </View>

        {/* White body */}
        <View
          style={{
            flex: 1,
            backgroundColor: C.branco,
            padding: 50,
            justifyContent: "space-between",
          }}
        >
          <View>
            <Text
              style={{
                fontSize: 11,
                color: C.cinza,
                marginBottom: 6,
                textTransform: "uppercase",
              }}
            >
              Preparado para
            </Text>
            <Text
              style={{
                fontSize: 22,
                fontWeight: 600,
                color: C.marrom,
                marginBottom: 4,
              }}
            >
              {ownerNome}
            </Text>
            <Text style={{ fontSize: 12, color: C.cinza }}>
              {properties.length} imóve
              {properties.length !== 1 ? "is" : "l"} sob gestão
            </Text>
          </View>
          <View>
            <View
              style={{
                height: 1,
                backgroundColor: C.cinzaClaro,
                marginBottom: 16,
              }}
            />
            <Text style={{ fontSize: 9, color: C.cinza }}>
              Este relatório é confidencial e destinado exclusivamente ao
              destinatário. Valora Gestão de Patrimônio Imobiliário.
            </Text>
          </View>
        </View>
      </Page>

      {/* ═══════════════════════════════════════════════════════
          PAGE 2 — CARTA + KPIs
      ═══════════════════════════════════════════════════════ */}
      <Page style={styles.page}>
        {footer}

        {/* Carta */}
        <View style={{ marginBottom: 28 }}>
          <Text
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: C.marrom,
              marginBottom: 12,
            }}
          >
            Prezado(a) {ownerNome},
          </Text>
          <Text
            style={{
              fontSize: 10,
              color: C.texto,
              lineHeight: 1.7,
              marginBottom: 8,
            }}
          >
            Segue o relatório de gestão referente ao mês de {mesLabel}. Neste
            período, os seus imóveis geraram uma receita bruta de{" "}
            {fmt(kpis.receitaBruta)}, com repasse líquido de{" "}
            {fmt(kpis.repasse)} e ocupação média de {kpis.avgOccupancy}%.
          </Text>
          {kpis.receitaBruta > 0 ? (
            <Text style={{ fontSize: 10, color: C.texto, lineHeight: 1.7 }}>
              {delta && delta.receitaDelta !== null && delta.receitaDelta > 0
                ? `Destaque positivo: a receita cresceu ${delta.receitaDelta}% em relação ao mês anterior, reflexo do bom desempenho operacional do portfólio.`
                : delta &&
                  delta.receitaDelta !== null &&
                  delta.receitaDelta < 0
                ? `A receita apresentou variação de ${delta.receitaDelta}% em relação ao mês anterior. Continuamos monitorando o portfólio para maximizar o desempenho.`
                : "Continuamos a trabalhar para maximizar a rentabilidade do seu portfólio imobiliário."}
            </Text>
          ) : (
            <Text style={{ fontSize: 10, color: C.texto, lineHeight: 1.7 }}>
              Este relatório consolida as informações operacionais e financeiras
              do período.
            </Text>
          )}
          <Text
            style={{ fontSize: 10, color: C.cinza, marginTop: 12 }}
          >
            {`Com os melhores cumprimentos,\nEquipa Valora`}
          </Text>
        </View>

        <View
          style={{
            height: 1,
            backgroundColor: C.cinzaClaro,
            marginBottom: 24,
          }}
        />

        {/* KPI grid */}
        <SectionHeader title="Resumo do Período" />
        <View
          style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}
        >
          {[
            {
              label: "Receita Bruta",
              value: fmt(kpis.receitaBruta),
              delta: delta?.receitaDelta,
            },
            {
              label: "Repasse Líquido",
              value: fmt(kpis.repasse),
              delta: delta?.repasseDelta,
            },
            {
              label: "Ocupação Média",
              value: `${kpis.avgOccupancy}%`,
              delta: delta?.occupancyDelta,
            },
          ].map((kpi, i) => KPICard(kpi, i))}
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {[
            {
              label: "Diária Média (ADR)",
              value: fmt(kpis.avgADR),
              delta: delta?.adrDelta,
            },
            { label: "RevPAR", value: fmt(kpis.avgRevPAR), delta: null },
            {
              label: "Noites Ocupadas",
              value: String(kpis.noitesOcupadas),
              delta: null,
            },
          ].map((kpi, i) => KPICard(kpi, i + 3))}
        </View>
      </Page>

      {/* ═══════════════════════════════════════════════════════
          PAGE 3 — DESEMPENHO POR IMÓVEL
      ═══════════════════════════════════════════════════════ */}
      <Page style={styles.page}>
        {footer}
        <SectionHeader title="Desempenho por Imóvel" />

        {/* Table header */}
        <View style={styles.tableHeaderRow}>
          {["Imóvel", "Receita", "Repasse", "Ocupação", "ADR", "Noites"].map(
            (h, i) => (
              <Text
                key={h}
                style={[
                  styles.tableHeaderCell,
                  i === 0 ? { flex: 2 } : { flex: 1, textAlign: "right" },
                ]}
              >
                {h}
              </Text>
            )
          )}
        </View>

        {properties.map((prop, i) => (
          <View
            key={prop.id}
            style={{
              flexDirection: "row",
              padding: 10,
              paddingLeft: 12,
              paddingRight: 12,
              borderBottomWidth: 1,
              borderBottomColor: C.cinzaClaro,
              backgroundColor: i % 2 === 0 ? C.branco : C.creme,
              alignItems: "center",
            }}
          >
            <View style={{ flex: 2 }}>
              <Text
                style={{ fontSize: 9, fontWeight: 600, color: C.texto }}
              >
                {prop.nome}
              </Text>
              <Text
                style={{ fontSize: 8, color: C.cinza, marginTop: 2 }}
              >
                {prop.bairro} · {prop.cidade}
              </Text>
              {/* Occupancy bar */}
              <View
                style={{
                  marginTop: 5,
                  height: 3,
                  backgroundColor: C.cinzaClaro,
                  borderRadius: 2,
                }}
              >
                <View
                  style={{
                    height: 3,
                    width: `${Math.min(prop.ocupacao, 100)}%`,
                    backgroundColor: C.bege,
                    borderRadius: 2,
                  }}
                />
              </View>
            </View>
            {[
              fmt(prop.receitaBruta),
              fmt(prop.repasse),
              `${prop.ocupacao}%`,
              fmt(prop.adr),
              String(prop.noitesOcupadas),
            ].map((v, j) => (
              <Text
                key={j}
                style={{
                  flex: 1,
                  textAlign: "right",
                  fontSize: 9,
                  color: C.texto,
                  fontWeight: j === 0 ? 600 : 400,
                }}
              >
                {v}
              </Text>
            ))}
          </View>
        ))}
      </Page>

      {/* ═══════════════════════════════════════════════════════
          PAGE 4 — ANÁLISE POR PLATAFORMA
      ═══════════════════════════════════════════════════════ */}
      <Page style={styles.page}>
        {footer}
        <SectionHeader title="Análise por Plataforma" />

        {platformData.length > 0 ? (
          <>
            {/* Table header */}
            <View style={styles.tableHeaderRow}>
              {["Plataforma", "Reservas", "Noites", "Receita", "% Total"].map(
                (h, i) => (
                  <Text
                    key={h}
                    style={[
                      styles.tableHeaderCell,
                      i === 0
                        ? { flex: 2 }
                        : { flex: 1, textAlign: "right" },
                    ]}
                  >
                    {h}
                  </Text>
                )
              )}
            </View>

            {platformData.map((p, i) => (
              <View
                key={p.plat}
                style={{
                  flexDirection: "row",
                  padding: 10,
                  paddingLeft: 12,
                  paddingRight: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: C.cinzaClaro,
                  backgroundColor: i % 2 === 0 ? C.branco : C.creme,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    flex: 2,
                    fontSize: 9,
                    fontWeight: 600,
                    color: C.texto,
                  }}
                >
                  {p.plat}
                </Text>
                <Text
                  style={{
                    flex: 1,
                    textAlign: "right",
                    fontSize: 9,
                    color: C.texto,
                  }}
                >
                  {p.count}
                </Text>
                <Text
                  style={{
                    flex: 1,
                    textAlign: "right",
                    fontSize: 9,
                    color: C.texto,
                  }}
                >
                  {p.noites}
                </Text>
                <Text
                  style={{
                    flex: 1,
                    textAlign: "right",
                    fontSize: 9,
                    fontWeight: 600,
                    color: C.texto,
                  }}
                >
                  {fmt(p.receita)}
                </Text>
                <Text
                  style={{
                    flex: 1,
                    textAlign: "right",
                    fontSize: 9,
                    color: C.cinza,
                  }}
                >
                  {p.pct}%
                </Text>
              </View>
            ))}

            {/* Visual bars */}
            <View style={{ marginTop: 24 }}>
              <Text
                style={{
                  fontSize: 9,
                  fontWeight: 600,
                  color: C.marrom,
                  marginBottom: 12,
                }}
              >
                Distribuição da Receita por Plataforma
              </Text>
              {platformData.map((p) => (
                <View key={p.plat} style={{ marginBottom: 10 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginBottom: 4,
                    }}
                  >
                    <Text style={{ fontSize: 8, color: C.texto }}>
                      {p.plat}
                    </Text>
                    <Text style={{ fontSize: 8, color: C.cinza }}>
                      {p.pct}% · {fmt(p.receita)}
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 8,
                      backgroundColor: C.cinzaClaro,
                      borderRadius: 4,
                    }}
                  >
                    <View
                      style={{
                        height: 8,
                        width: `${p.pct}%`,
                        backgroundColor: C.bege,
                        borderRadius: 4,
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          <View style={{ padding: 20, alignItems: "center" }}>
            <Text style={{ fontSize: 10, color: C.cinza }}>
              Sem reservas com dados de plataforma para este período.
            </Text>
          </View>
        )}
      </Page>

      {/* ═══════════════════════════════════════════════════════
          PAGE 5 — DRE
      ═══════════════════════════════════════════════════════ */}
      <Page style={styles.page}>
        {footer}
        <SectionHeader title="Demonstrativo de Resultado" />

        <View
          style={{
            borderWidth: 1,
            borderColor: C.cinzaClaro,
            borderRadius: 4,
          }}
        >
          {dre.map((line, i) => (
            <View
              key={i}
              style={[
                {
                  flexDirection: "row",
                  justifyContent: "space-between",
                  padding: 12,
                  paddingLeft: 16,
                  paddingRight: 16,
                  borderBottomWidth: i < dre.length - 1 ? 1 : 0,
                  borderBottomColor: C.cinzaClaro,
                },
                line.tipo === "resultado"
                  ? { backgroundColor: C.creme }
                  : {},
                line.tipo === "repasse"
                  ? { backgroundColor: C.marrom }
                  : {},
              ]}
            >
              <Text
                style={{
                  fontSize: 10,
                  color:
                    line.tipo === "repasse"
                      ? C.branco
                      : line.tipo === "resultado"
                      ? C.marrom
                      : C.texto,
                  fontWeight:
                    line.tipo === "resultado" || line.tipo === "repasse"
                      ? 600
                      : 400,
                }}
              >
                {line.item}
              </Text>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color:
                    line.tipo === "repasse"
                      ? C.bege
                      : line.tipo === "resultado"
                      ? C.marrom
                      : line.valor < 0
                      ? C.perigo
                      : C.sucesso,
                }}
              >
                {line.valor >= 0 ? fmt(line.valor) : `- ${fmt(Math.abs(line.valor))}`}
              </Text>
            </View>
          ))}
        </View>

        {/* Explanation box */}
        <View
          style={{
            marginTop: 16,
            backgroundColor: C.begeClaro,
            borderRadius: 4,
            padding: 14,
          }}
        >
          <Text
            style={{ fontSize: 8.5, color: C.marrom, lineHeight: 1.6 }}
          >
            {`O repasse ao proprietário é calculado a partir da receita bruta, após a dedução das despesas operacionais do imóvel (limpeza, manutenção e despesas fixas como condomínio e internet) e da taxa de gestão da Valora (${taxaPct}).`}
          </Text>
        </View>
      </Page>

      {/* ═══════════════════════════════════════════════════════
          PAGE 6 — DESPESAS DETALHADAS (conditional)
      ═══════════════════════════════════════════════════════ */}
      {despesas.length > 0 && (
        <Page style={styles.page}>
          {footer}
          <SectionHeader title="Despesas do Período" />

          {/* Table header */}
          <View style={styles.tableHeaderRow}>
            {["Data", "Descrição", "Valor"].map((h, i) => (
              <Text
                key={h}
                style={[
                  styles.tableHeaderCell,
                  i === 0
                    ? { width: 60 }
                    : i === 1
                    ? { flex: 1 }
                    : { width: 80, textAlign: "right" },
                ]}
              >
                {h}
              </Text>
            ))}
          </View>

          {despesas.map((d, i) => (
            <View
              key={d.id}
              style={{
                flexDirection: "row",
                padding: 9,
                paddingLeft: 12,
                paddingRight: 12,
                borderBottomWidth: 1,
                borderBottomColor: C.cinzaClaro,
                backgroundColor: i % 2 === 0 ? C.branco : C.creme,
              }}
            >
              <Text style={{ fontSize: 9, color: C.cinza, width: 60 }}>
                {new Date(d.data + "T12:00:00").toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "short",
                })}
              </Text>
              <Text style={{ flex: 1, fontSize: 9, color: C.texto }}>
                {d.descricao}
              </Text>
              <Text
                style={{
                  width: 80,
                  fontSize: 9,
                  fontWeight: 600,
                  color: C.perigo,
                  textAlign: "right",
                }}
              >
                {fmt(d.valor)}
              </Text>
            </View>
          ))}

          {/* Total */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              padding: 10,
              paddingLeft: 12,
              paddingRight: 12,
              backgroundColor: C.creme,
              borderTopWidth: 1,
              borderTopColor: C.cinzaClaro,
            }}
          >
            <Text style={{ fontSize: 9, fontWeight: 600, color: C.marrom }}>
              Total: {fmt(despesas.reduce((s, d) => s + d.valor, 0))}
            </Text>
          </View>
        </Page>
      )}

      {/* ═══════════════════════════════════════════════════════
          PAGE 7 — PRÓXIMO PERÍODO
      ═══════════════════════════════════════════════════════ */}
      <Page style={styles.page}>
        {footer}
        <SectionHeader title="Próximo Período" />

        {/* Next repasse card */}
        {nextRepasse && (
          <View
            style={{
              backgroundColor: C.marrom,
              borderRadius: 6,
              padding: 20,
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                fontSize: 8,
                color: "rgba(255,255,255,0.6)",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              Próximo Repasse
            </Text>
            <Text
              style={{
                fontSize: 26,
                fontWeight: 700,
                color: C.bege,
                marginBottom: 4,
              }}
            >
              {fmt(nextRepasse.valor)}
            </Text>
            <Text style={{ fontSize: 9, color: "rgba(255,255,255,0.75)" }}>
              Previsto para {nextRepasse.dataLabel}
            </Text>
            {nextRepasse.contaBancaria && (
              <Text
                style={{
                  fontSize: 9,
                  color: "rgba(255,255,255,0.6)",
                  marginTop: 4,
                }}
              >
                {nextRepasse.contaBancaria}
              </Text>
            )}
          </View>
        )}

        {/* Upcoming reservations */}
        {upcoming.length > 0 && (
          <View style={{ marginBottom: 24 }}>
            <SectionHeader title="Próximas Entradas" />
            {upcoming.map((r, i) => (
              <View
                key={r.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 10,
                  paddingLeft: 12,
                  paddingRight: 12,
                  borderBottomWidth: i < upcoming.length - 1 ? 1 : 0,
                  borderBottomColor: C.cinzaClaro,
                  backgroundColor: i % 2 === 0 ? C.branco : C.creme,
                }}
              >
                <View style={{ flex: 2 }}>
                  <Text
                    style={{ fontSize: 9, fontWeight: 600, color: C.texto }}
                  >
                    {r.hospede}
                  </Text>
                  <Text
                    style={{ fontSize: 8, color: C.cinza, marginTop: 2 }}
                  >
                    {r.imovelNome}
                  </Text>
                </View>
                <Text style={{ flex: 1, fontSize: 9, color: C.texto }}>
                  {r.checkin}
                </Text>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 9,
                    color: C.cinza,
                    textAlign: "center",
                  }}
                >
                  {r.noites}n
                </Text>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 9,
                    fontWeight: 600,
                    color: C.marrom,
                    textAlign: "right",
                  }}
                >
                  {fmt(r.valor)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Historical summary */}
        <View>
          <SectionHeader title="Histórico — Últimos 6 Meses" />
          <View style={styles.tableHeaderRow}>
            {["Mês", "Receita Bruta", "Repasse", "Ocupação", "ADR"].map(
              (h, i) => (
                <Text
                  key={h}
                  style={[
                    styles.tableHeaderCell,
                    { flex: 1, textAlign: i > 0 ? "right" : "left" },
                  ]}
                >
                  {h}
                </Text>
              )
            )}
          </View>
          {history.map((h, i) => (
            <View
              key={h.mesValue}
              style={{
                flexDirection: "row",
                padding: 8,
                paddingLeft: 12,
                paddingRight: 12,
                borderBottomWidth: i < history.length - 1 ? 1 : 0,
                borderBottomColor: C.cinzaClaro,
                backgroundColor: i % 2 === 0 ? C.branco : C.creme,
              }}
            >
              {[
                h.mes,
                fmt(h.bruto),
                fmt(h.repasse),
                `${h.ocupacao}%`,
                fmt(h.adr),
              ].map((v, j) => (
                <Text
                  key={j}
                  style={{
                    flex: 1,
                    fontSize: 9,
                    color: C.texto,
                    textAlign: j > 0 ? "right" : "left",
                    fontWeight: j === 0 ? 600 : 400,
                  }}
                >
                  {v}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </Page>

      {/* ═══════════════════════════════════════════════════════
          PAGE FINAL — OBSERVAÇÕES (só renderiza se preenchido)
      ═══════════════════════════════════════════════════════ */}
      {observacoes && observacoes.trim().length > 0 && (
        <Page style={styles.page}>
          {footer}
          <SectionHeader title="Observações e Análise do Período" />
          <View
            style={{
              borderWidth: 1,
              borderColor: C.cinzaClaro,
              borderRadius: 6,
              padding: 24,
              marginBottom: 20,
              backgroundColor: C.creme,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                color: C.texto,
                lineHeight: 1.8,
              }}
            >
              {observacoes}
            </Text>
          </View>
          {/* Assinatura */}
          <View
            style={{
              marginTop: 32,
              paddingTop: 20,
              borderTopWidth: 1,
              borderTopColor: C.cinzaClaro,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <View>
              <Text style={{ fontSize: 9, color: C.cinza, marginBottom: 4 }}>
                Elaborado por
              </Text>
              <View style={{ flexDirection: "row", alignItems: "baseline" }}>
                <Text style={{ fontSize: 13, fontWeight: 700, color: C.bege }}>V</Text>
                <Text style={{ fontSize: 13, fontWeight: 700, color: C.marrom }}>ALORA</Text>
              </View>
              <Text style={{ fontSize: 8, color: C.cinza, marginTop: 2 }}>
                Gestão de Patrimônio Imobiliário
              </Text>
            </View>
            <Text style={{ fontSize: 9, color: C.cinza }}>
              {mesLabel}
            </Text>
          </View>
        </Page>
      )}
    </Document>
  )
}
