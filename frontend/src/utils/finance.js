import { formatMoney, formatPercent, todayISO } from './format.js'

export const sum = (list, tipo) =>
  list.filter(t => t.tipo === tipo).reduce((total, t) => total + Number(t.valor || 0), 0)

export function inPeriod(transactions, period, now = new Date()) {
  const today = todayISO(now)

  if (period === 'week') {
    const start = todayISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6))
    return transactions.filter(t => t.data >= start && t.data <= today)
  }

  if (period === 'future') return splitByToday(transactions, now).upcoming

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

// Mostra as maiores categorias e soma o resto em "Outras", para a lista sempre fechar com o total.
export function topCategories(categories, limit = 5) {
  if (categories.length <= limit + 1) return categories
  const rest = categories.slice(limit).reduce((total, c) => total + c.total, 0)
  return [...categories.slice(0, limit), { categoria: 'Outras', total: rest }]
}

// Separa o que já aconteceu (na ordem recebida) do que ainda vai acontecer (o mais próximo primeiro).
export function splitByToday(transactions, now = new Date()) {
  const today = todayISO(now)
  return {
    past: transactions.filter(t => !(t.data > today)),
    upcoming: transactions.filter(t => t.data > today).sort((a, b) => a.data.localeCompare(b.data)),
  }
}

// O saldo da API soma tudo, inclusive datas futuras. Aqui o mês é refeito dia a dia a partir dele:
//   anterior + entrou - saiu = hoje        hoje + futuros do mês = previsto
// O gráfico usa os mesmos dias, então o ponto de hoje é sempre igual ao saldo de hoje.
// As contas são em centavos para não acumular erro de arredondamento.
export function monthStatement(transactions, saldo, now = new Date()) {
  const today = todayISO(now)
  const month = today.slice(0, 7)
  const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const cents = t => Math.round(Number(t.valor || 0) * 100) * (t.tipo === 'RECEITA' ? 1 : -1)
  const net = list => list.reduce((acc, t) => acc + cents(t), 0)

  const inMonth = transactions.filter(t => t.data?.startsWith(month))
  const past = inMonth.filter(t => t.data <= today)
  const future = inMonth.filter(t => t.data > today)
  const later = transactions.filter(t => t.data?.slice(0, 7) > month)
  const opening = Math.round(Number(saldo || 0) * 100) - net(later) - net(inMonth)

  let balance = opening
  const days = Array.from({ length: total }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`
    balance += net(inMonth.filter(t => t.data === date))
    return { day: i + 1, date, balance: balance / 100 }
  })

  return {
    opening: opening / 100,
    income: net(past.filter(t => t.tipo === 'RECEITA')) / 100,
    expense: Math.abs(net(past.filter(t => t.tipo !== 'RECEITA'))) / 100,
    current: days[now.getDate() - 1].balance,
    future: net(future) / 100,
    hasFuture: future.length > 0,
    forecast: days[total - 1].balance,
    days,
    today: now.getDate(),
  }
}

// Quanto saiu no mês passado até este mesmo dia. Sem lançamentos naquele mês, não há o que comparar.
export function lastMonthExpense(transactions, now = new Date()) {
  const lastDay = new Date(now.getFullYear(), now.getMonth(), 0)
  const date = todayISO(new Date(lastDay.getFullYear(), lastDay.getMonth(), Math.min(now.getDate(), lastDay.getDate())))
  const month = transactions.filter(t => t.data?.startsWith(date.slice(0, 7)))
  return month.length === 0 ? null : { date, total: sum(month.filter(t => t.data <= date), 'DESPESA') }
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

  // "Gastou mais do que recebeu" fala do que já aconteceu, então ignora datas futuras.
  const { past } = splitByToday(monthTransactions)
  const receitas = sum(past, 'RECEITA')
  const despesas = sum(past, 'DESPESA')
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
