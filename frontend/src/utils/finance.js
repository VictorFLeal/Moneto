import { formatMoney, formatPercent, todayISO } from './format'

export const sum = (list, tipo) =>
  list.filter(t => t.tipo === tipo).reduce((total, t) => total + Number(t.valor || 0), 0)

export function inPeriod(transactions, period, now = new Date()) {
  const today = todayISO(now)

  if (period === 'week') {
    const start = todayISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6))
    return transactions.filter(t => t.data >= start && t.data <= today)
  }

  // "2026-12" para o mês e "2026" para o ano.
  const prefix = today.slice(0, period === 'month' ? 7 : 4)
  return transactions.filter(t => t.data?.startsWith(prefix))
}

export function expensesByCategory(transactions) {
  const totals = {}
  transactions
    .filter(t => t.tipo === 'DESPESA')
    .forEach(t => { totals[t.categoria] = (totals[t.categoria] || 0) + Number(t.valor || 0) })

  return Object.entries(totals)
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total)
}

// Junta cada orçamento com o que já foi gasto no mês.
export function budgetUsage(budgets, monthTransactions) {
  const spent = Object.fromEntries(expensesByCategory(monthTransactions).map(c => [c.categoria, c.total]))

  return budgets
    .filter(b => Number(b.limite) > 0)
    .map(b => {
      const gasto = spent[b.categoria] || 0
      return { ...b, limite: Number(b.limite), gasto, percent: formatPercent(gasto, Number(b.limite)) }
    })
    .sort((a, b) => b.percent - a.percent)
}

// Avisos calculados a partir dos dados reais. São regras simples, não IA.
export function buildAlerts({ budgets, monthTransactions, goals = [] }) {
  const alerts = budgetUsage(budgets, monthTransactions)
    .filter(b => b.percent >= 80)
    .map(b => ({
      id: `budget-${b.id}`,
      level: b.percent >= 100 ? 'danger' : 'warning',
      title: b.percent >= 100 ? `${b.categoria} passou do limite` : `${b.categoria} perto do limite`,
      body: `${formatMoney(b.gasto)} de ${formatMoney(b.limite)} neste mês (${b.percent}%).`,
      to: '/dashboard/transactions',
    }))

  const receitas = sum(monthTransactions, 'RECEITA')
  const despesas = sum(monthTransactions, 'DESPESA')
  if (despesas > receitas) {
    alerts.push({
      id: 'month-negative',
      level: 'warning',
      title: 'Você gastou mais do que recebeu',
      body: `Diferença de ${formatMoney(despesas - receitas)} neste mês.`,
      to: '/dashboard/reports',
    })
  }

  const limit = new Date()
  limit.setDate(limit.getDate() + 30)
  goals
    .filter(g => g.prazo && g.status !== 'concluida' && g.prazo >= todayISO() && g.prazo <= todayISO(limit))
    .forEach(g => alerts.push({
      id: `goal-${g.id}`,
      level: 'info',
      title: `A meta "${g.titulo}" vence em breve`,
      body: `Faltam ${formatMoney(Math.max(0, g.valorMeta - (g.valorAtual || 0)))}.`,
      to: '/dashboard/goals',
    }))

  return alerts
}
