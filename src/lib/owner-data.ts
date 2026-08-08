import {
  getLastNMonths,
  today,
  type ProprietarioRow,
  type RepasseRow,
  type ReservaRow,
  type ImoveiRow,
} from './queries'

/* ─── MES_OPTIONS ────────────────────────────────────────────── */
export function getMesOptions() {
  return getLastNMonths(6)
    .map((m) => ({ value: m.key, label: mesLabel(m.key) }))
    .reverse()
}

export function mesLabel(key: string) {
  const [year, month] = key.split('-').map(Number)
  const d = new Date(year, month - 1, 1)
  return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

export function proximoMesLabel(key: string) {
  const [year, month] = key.split('-').map(Number)
  const d = new Date(year, month, 1) // next month
  return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

/** Número real de dias do mês referente à chave "YYYY-MM". */
function daysInMonthOf(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

/* ─── Rentabilidade anual ────────────────────────────────────── */
// Calcula: (repasse dos últimos 12 meses) ÷ (valor total dos imóveis) × 100
// Retorna null se nenhum imóvel tem valor cadastrado
export function computeOwnerRentabilidade(
  repasses: RepasseRow[],
  imoveis: ImoveiRow[],
  owner: ProprietarioRow
): number | null {
  const totalValor = owner.imoveisIds
    .map((id) => imoveis.find((im) => im.id === id)?.valorImovel ?? 0)
    .reduce((s, v) => s + v, 0)

  if (totalValor === 0) return null

  const last12 = getLastNMonths(12).map((m) => m.key)
  const repasse12m = repasses
    .filter((r) => owner.imoveisIds.includes(r.imovelId) && last12.includes(r.mes))
    .reduce((s, r) => s + r.repasse, 0)

  return parseFloat(((repasse12m / totalValor) * 100).toFixed(1))
}

/* ─── computeOwnerKPIs ───────────────────────────────────────── */
export function computeOwnerKPIs(
  repasses: RepasseRow[],
  owner: ProprietarioRow,
  month: string
) {
  const ownerRepasses = repasses.filter(
    (r) => owner.imoveisIds.includes(r.imovelId) && r.mes === month
  )

  const receitaBruta = ownerRepasses.reduce((s, r) => s + r.receitaBruta, 0)
  const totalDespesas = ownerRepasses.reduce((s, r) => s + r.despesasImovel + r.despesasFixas, 0)
  const taxaGestora = ownerRepasses.reduce((s, r) => s + r.taxaGestora, 0)
  const repasse = ownerRepasses.reduce((s, r) => s + r.repasse, 0)
  const noitesOcupadas = ownerRepasses.reduce((s, r) => s + r.noitesOcupadas, 0)

  // Ocupação sobre a CARTEIRA INTEIRA, não só sobre os imóveis com
  // movimento. Antes o denominador contava apenas os imóveis com dados no
  // mês, então um proprietário com dois imóveis — um cheio e outro parado —
  // via 100% de ocupação em vez de 50%. Um imóvel vago é justamente o que
  // ele precisa de ver.
  const totalDiasDisponiveis = owner.imoveisIds.length * daysInMonthOf(month)
  const avgOccupancy =
    totalDiasDisponiveis > 0
      ? Math.min(100, Math.round((noitesOcupadas / totalDiasDisponiveis) * 100))
      : 0

  // ADR: receita total ÷ noites ocupadas (não média de ADRs)
  const avgADR = noitesOcupadas > 0 ? Math.round(receitaBruta / noitesOcupadas) : 0

  const avgRevPAR = avgADR > 0 ? Math.round(avgADR * (avgOccupancy / 100)) : 0
  const vacancia = 100 - avgOccupancy

  return {
    receitaBruta,
    totalDespesas,
    taxaGestora,
    repasse,
    avgOccupancy,
    avgADR,
    avgRevPAR,
    vacancia,
    noitesOcupadas,
    taxaGestoraPercent: owner.taxaGestora,
  }
}

/* ─── computeOwnerHistory ────────────────────────────────────── */
export function computeOwnerHistory(
  repasses: RepasseRow[],
  owner: ProprietarioRow,
  n = 6
) {
  return getLastNMonths(n)
    .map((m) => {
      const reps = repasses.filter(
        (r) => owner.imoveisIds.includes(r.imovelId) && r.mes === m.key
      )
      const bruto = reps.reduce((s, r) => s + r.receitaBruta, 0)
      const rep = reps.reduce((s, r) => s + r.repasse, 0)
      const noites = reps.reduce((s, r) => s + r.noitesOcupadas, 0)
      // mesmo critério do KPI: denominador é a carteira toda
      const totalDias = owner.imoveisIds.length * daysInMonthOf(m.key)
      const ocupacao = totalDias > 0 ? Math.min(100, Math.round((noites / totalDias) * 100)) : 0
      const adr = noites > 0 ? Math.round(bruto / noites) : 0
      return {
        mes: m.label.split('/')[0], // ex: "abr"
        mesValue: m.key,
        bruto,
        repasse: rep,
        ocupacao,
        adr,
      }
    })
}

/* ─── computeOwnerDRE ────────────────────────────────────────── */
export function computeOwnerDRE(
  repasses: RepasseRow[],
  owner: ProprietarioRow,
  month: string
) {
  const ownerRepasses = repasses.filter(
    (r) => owner.imoveisIds.includes(r.imovelId) && r.mes === month
  )

  const receitaBruta = ownerRepasses.reduce((s, r) => s + r.receitaBruta, 0)
  const despesasImovel = ownerRepasses.reduce((s, r) => s + r.despesasImovel, 0)
  const despesasFixas = ownerRepasses.reduce((s, r) => s + r.despesasFixas, 0)
  const taxaGestora = ownerRepasses.reduce((s, r) => s + r.taxaGestora, 0)
  const repasse = ownerRepasses.reduce((s, r) => s + r.repasse, 0)
  const receitaLiquida = receitaBruta - despesasImovel - despesasFixas

  return [
    { item: 'Receita Bruta', valor: receitaBruta, tipo: 'receita' as const },
    { item: '(-) Limpeza e Manutenção', valor: -despesasImovel, tipo: 'despesa' as const },
    { item: '(-) Despesas Fixas (Cond./Internet)', valor: -despesasFixas, tipo: 'despesa' as const },
    { item: '(=) Receita Líquida', valor: receitaLiquida, tipo: 'resultado' as const },
    { item: `(-) Taxa Gestora (${owner.taxaGestora}%)`, valor: -taxaGestora, tipo: 'despesa' as const },
    { item: '(=) Repasse ao Proprietário', valor: repasse, tipo: 'repasse' as const },
  ]
}

/* ─── computeOwnerForecast ───────────────────────────────────── */
export function computeOwnerForecast(
  reservas: ReservaRow[],
  owner: ProprietarioRow,
  repasses: RepasseRow[]
) {
  const todayStr = today()
  const [yr, mo] = todayStr.slice(0, 7).split('-').map(Number)
  const endOfMonth = new Date(yr, mo, 0).toISOString().split('T')[0]

  const futureReservas = reservas.filter((r) => {
    if (!owner.imoveisIds.includes(r.imovelId)) return false
    if (r.status === 'cancelada' || r.status === 'concluida') return false
    return r.checkin >= todayStr && r.checkin <= endOfMonth
  })

  const confirmadas = futureReservas.filter(
    (r) => r.status === 'confirmada' || r.status === 'em_andamento'
  )
  const pendentes = futureReservas.filter((r) => r.status === 'pendente')

  const valorConfirmado = confirmadas.reduce((s, r) => s + r.valor, 0)
  const valorPendente = pendentes.reduce((s, r) => s + r.valor, 0)

  // Estimate based on previous month + 10% growth
  const prevKey = (() => {
    const d = new Date(yr, mo - 2, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })()
  const prevRepasses = repasses.filter(
    (r) => owner.imoveisIds.includes(r.imovelId) && r.mes === prevKey
  )
  const prevBruto = prevRepasses.reduce((s, r) => s + r.receitaBruta, 0)
  const baseValue = prevBruto || valorConfirmado + valorPendente || 0
  const previstoTotal = baseValue > 0 ? Math.round(baseValue * 1.1) : 0

  const prevNoites = prevRepasses.reduce((s, r) => s + r.noitesOcupadas, 0)
  // mesmo critério dos KPIs: denominador é a carteira toda
  const prevTotalDias = owner.imoveisIds.length * daysInMonthOf(prevKey)
  const prevOccupancy = prevTotalDias > 0
    ? Math.min(100, Math.round((prevNoites / prevTotalDias) * 100))
    : 0

  return {
    previstoTotal,
    // Valores reais das reservas do mês — sem estimativas sintéticas.
    confirmadas: valorConfirmado,
    pendentes: valorPendente,
    ocupacaoEstimada: Math.max(0, Math.min(100, prevOccupancy + 5)),
  }
}

/* ─── computeOwnerPropertyBreakdown ─────────────────────────── */
export function computeOwnerPropertyBreakdown(
  repasses: RepasseRow[],
  imoveis: ImoveiRow[],
  owner: ProprietarioRow,
  month: string
) {
  return owner.imoveisIds.map((id) => {
    const im = imoveis.find((i) => i.id === id)
    const rep = repasses.find((r) => r.imovelId === id && r.mes === month)
    return {
      id,
      nome: im?.nome ?? '',
      bairro: im?.bairro ?? '',
      cidade: im?.cidade ?? '',
      foto: im?.foto ?? null,
      status: im?.status ?? '',
      plataforma: im?.plataforma ?? null,
      avaliacao: im?.avaliacao ?? null,
      receitaBruta: rep?.receitaBruta ?? 0,
      repasse: rep?.repasse ?? 0,
      despesasImovel: rep?.despesasImovel ?? 0,
      despesasFixas: rep?.despesasFixas ?? 0,
      taxaGestora: rep?.taxaGestora ?? 0,
      noitesOcupadas: rep?.noitesOcupadas ?? 0,
      adr: rep?.adr ?? 0,
      ocupacao: rep?.ocupacao ?? 0,
    }
  })
}

/* ─── computeOwnerNextRepasse ────────────────────────────────── */
export function computeOwnerNextRepasse(
  repasses: RepasseRow[],
  owner: ProprietarioRow,
  month: string
) {
  const ownerRepasses = repasses.filter(
    (r) => owner.imoveisIds.includes(r.imovelId) && r.mes === month
  )
  const totalRepasse = ownerRepasses.reduce((s, r) => s + r.repasse, 0)
  if (totalRepasse === 0) return null

  // Determine dominant status
  const statusCounts = { pago: 0, pendente: 0, atrasado: 0 }
  for (const r of ownerRepasses) {
    statusCounts[r.repasseStatus] = (statusCounts[r.repasseStatus] ?? 0) + 1
  }
  const status = (
    statusCounts.atrasado > 0 ? 'atrasado'
    : statusCounts.pago === ownerRepasses.length ? 'pago'
    : 'pendente'
  ) as 'pago' | 'pendente' | 'atrasado'

  return {
    valor: totalRepasse,
    dataLabel: `10 de ${proximoMesLabel(month)}`,
    status,
    contaBancaria: owner.contaBancaria,
  }
}

/* ─── computeOwnerUpcomingReservations ──────────────────────── */
export function computeOwnerUpcomingReservations(
  reservas: ReservaRow[],
  imoveis: ImoveiRow[],
  owner: ProprietarioRow,
  limit = 4
) {
  const todayStr = today()
  return reservas
    .filter((r) => {
      if (!owner.imoveisIds.includes(r.imovelId)) return false
      if (r.status === 'cancelada' || r.status === 'concluida') return false
      return r.checkin >= todayStr
    })
    .sort((a, b) => a.checkin.localeCompare(b.checkin))
    .slice(0, limit)
    .map((r, idx) => {
      const im = imoveis.find((i) => i.id === r.imovelId)
      const checkinDate = new Date(r.checkin + 'T12:00:00')
      const checkoutDate = new Date(r.checkout + 'T12:00:00')
      const noites = Math.round(
        (checkoutDate.getTime() - checkinDate.getTime()) / (1000 * 60 * 60 * 24)
      )
      const daysDiff = Math.round(
        (checkinDate.getTime() - new Date(todayStr + 'T12:00:00').getTime()) /
          (1000 * 60 * 60 * 24)
      )
      const checkinFormatted = checkinDate.toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'short',
      })
      return {
        id: r.id,
        idx,
        imovelNome: im?.nome ?? r.imovel,
        imovelId: r.imovelId,
        hospede: r.hospede.split(' ')[0],
        checkin: checkinFormatted,
        noites,
        plataforma: r.plataforma,
        status: r.status,
        valor: r.valor,
        daysDiff,
      }
    })
}

/* ─── computeRelatorioPlataformas ────────────────────────────── */
/**
 * Quebra da receita do mês por plataforma, para a secção "Análise por
 * Plataforma" do relatório.
 *
 * Estava duplicada em três sítios (print view, PDF e agora o .docx). Uma só
 * cópia, porque tem um problema conhecido a corrigir de uma vez:
 *
 * ATENÇÃO — regime divergente. Filtra por `checkin` dentro do mês e soma o
 * `valor` INTEIRO da reserva, enquanto o resto do relatório (DRE, KPIs,
 * histórico) usa competência rateada por noite via `noitesNoMes`. Numa
 * estadia a cavalo entre dois meses os dois métodos não fecham: a soma
 * desta tabela pode não bater com a Receita Bruta do DRE na mesma folha.
 * Mantido como estava para não mudar números sem decisão — quando se
 * corrigir, corrige nos três exportadores ao mesmo tempo.
 */
export function computeRelatorioPlataformas(
  reservas: ReservaRow[],
  imovelIds: string[],
  mes: string
) {
  const mesReservas = reservas.filter(
    (r) =>
      imovelIds.includes(r.imovelId) &&
      r.checkin.startsWith(mes) &&
      r.status !== 'cancelada' &&
      r.tipo !== 'bloqueio'
  )
  const totalReceita = mesReservas.reduce((s, r) => s + r.valor, 0)

  return ['Airbnb', 'Booking', 'Direto']
    .map((plat) => {
      const res = mesReservas.filter((r) => r.plataforma === plat)
      const receita = res.reduce((s, r) => s + r.valor, 0)
      const noites = res.reduce((s, r) => {
        const dias = Math.round(
          (new Date(r.checkout + 'T12:00:00').getTime() -
            new Date(r.checkin + 'T12:00:00').getTime()) /
            86400000
        )
        return s + Math.max(0, dias)
      }, 0)
      return {
        plat,
        count: res.length,
        receita,
        noites,
        pct: totalReceita > 0 ? Math.round((receita / totalReceita) * 100) : 0,
      }
    })
    .filter((pl) => pl.count > 0)
}

/* ─── computeMonthDelta ──────────────────────────────────────── */
export function computeMonthDelta(
  repasses: RepasseRow[],
  owner: ProprietarioRow,
  currentMonth: string
) {
  const months = getLastNMonths(7) // 7 to have a previous for the oldest month shown
  const idx = months.findIndex((m) => m.key === currentMonth)
  if (idx <= 0) return null

  const prevMonth = months[idx - 1].key
  const current = computeOwnerKPIs(repasses, owner, currentMonth)
  const prev = computeOwnerKPIs(repasses, owner, prevMonth)

  if (prev.receitaBruta === 0) return null

  return {
    receitaDelta: Math.round(
      ((current.receitaBruta - prev.receitaBruta) / prev.receitaBruta) * 100
    ),
    repasseDelta:
      prev.repasse > 0
        ? Math.round(((current.repasse - prev.repasse) / prev.repasse) * 100)
        : null,
    occupancyDelta: current.avgOccupancy - prev.avgOccupancy,
    adrDelta:
      prev.avgADR > 0
        ? Math.round(((current.avgADR - prev.avgADR) / prev.avgADR) * 100)
        : null,
  }
}
