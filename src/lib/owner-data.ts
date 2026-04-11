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

/* ─── Rentabilidade (configurável por proprietário) ─────────── */
const RENTABILIDADE_DEFAULTS = 8.0
export function getOwnerRentabilidade(_ownerId: string): number {
  return RENTABILIDADE_DEFAULTS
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

  const avgOccupancy =
    ownerRepasses.length > 0
      ? Math.round(ownerRepasses.reduce((s, r) => s + r.ocupacao, 0) / ownerRepasses.length)
      : 0

  const avgADR =
    ownerRepasses.length > 0
      ? Math.round(ownerRepasses.reduce((s, r) => s + r.adr, 0) / ownerRepasses.length)
      : 0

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
      const ocupacao =
        reps.length > 0
          ? Math.round(reps.reduce((s, r) => s + r.ocupacao, 0) / reps.length)
          : 0
      const adr =
        reps.length > 0
          ? Math.round(reps.reduce((s, r) => s + r.adr, 0) / reps.length)
          : 0
      return {
        mes: m.label.split('/')[0], // ex: "abr"
        mesValue: m.key,
        bruto,
        repasse: rep,
        ocupacao,
        adr,
      }
    })
    .reverse()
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
  const previstoTotal = Math.round((prevBruto || valorConfirmado + valorPendente) * 1.1)

  const prevOccupancy =
    prevRepasses.length > 0
      ? Math.round(prevRepasses.reduce((s, r) => s + r.ocupacao, 0) / prevRepasses.length)
      : 0

  return {
    previstoTotal,
    confirmadas: valorConfirmado || Math.round(previstoTotal * 0.7),
    pendentes: valorPendente || Math.round(previstoTotal * 0.3),
    ocupacaoEstimada: Math.min(prevOccupancy + 5, 95),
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
