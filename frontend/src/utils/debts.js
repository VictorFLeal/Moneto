// 50 anos. Sem um limite, uma dívida que só cresce faria a conta rodar para sempre.
export const MAX_MONTHS = 600

const toCents = value => Math.round(Number(value || 0) * 100)
const left = d => d.total - d.paid

const byRate = (a, b) => b.rate - a.rate || left(a) - left(b)
const byBalance = (a, b) => left(a) - left(b) || b.rate - a.rate

// Avalanche: maior juro primeiro. Bola de Neve: menor saldo primeiro.
// Híbrido: quita a menor e depois segue pelo maior juro.
export function orderDebts(debts, strategy) {
  if (strategy === 'avalanche') return [...debts].sort(byRate)
  const smallest = [...debts].sort(byBalance)
  if (strategy === 'snowball' || smallest.length === 0) return smallest
  return [smallest[0], ...smallest.slice(1).sort(byRate)]
}

// Repete mês a mês: soma o juro, paga os mínimos e usa o que sobrou na ordem dada.
// Com rollover, o mínimo de uma dívida quitada continua sendo pago, agora na próxima da fila.
// As contas são em centavos. "months" é null quando as dívidas não acabam nesse ritmo.
function simulate(queue, { extra = 0, rollover = true } = {}) {
  const debts = queue
    .map(d => ({ id: d.id, balance: toCents(left(d)), rate: Number(d.rate || 0) / 100, min: toCents(d.minPayment) }))
    .filter(d => d.balance > 0)
  const monthly = debts.reduce((total, d) => total + d.min, 0) + Math.max(0, toCents(extra))
  const firstInterest = debts.reduce((total, d) => total + Math.round(d.balance * d.rate), 0)

  const paidOffAt = {}
  let interest = 0
  let month = 0

  while (debts.some(d => d.balance > 0) && month < MAX_MONTHS) {
    month += 1
    let available = monthly
    const pay = (d, limit) => {
      const value = Math.min(d.balance, limit)
      d.balance -= value
      available -= value
      if (d.balance === 0) paidOffAt[d.id] ??= month
    }
    const open = debts.filter(d => d.balance > 0)

    for (const d of open) {
      const charge = Math.round(d.balance * d.rate)
      d.balance += charge
      interest += charge
    }
    for (const d of open) pay(d, d.min)
    if (rollover) for (const d of open) pay(d, available)
  }

  const done = debts.every(d => d.balance === 0)
  return {
    months: done ? month : null,
    interest: done ? interest / 100 : null,
    monthly: monthly / 100,
    firstInterest: firstInterest / 100,
    paidOffAt,
  }
}

export const simulatePlan = (debts, strategy, extra = 0) => simulate(orderDebts(debts, strategy), { extra })

// Referência da economia: só o mínimo de cada dívida, e o pagamento dela para quando ela acaba.
export const simulateMinimum = debts => simulate(debts, { rollover: false })

// Juros que deixam de ser pagos. É null quando um dos dois lados nunca termina, porque não há o que comparar.
export function interestSaved(plan, reference) {
  if (plan.months === null || reference.months === null) return null
  return Math.max(0, (toCents(reference.interest) - toCents(plan.interest)) / 100)
}
