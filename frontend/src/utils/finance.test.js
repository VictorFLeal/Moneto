import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAlerts, inPeriod, lastMonthExpense, monthStatement, splitByToday } from './finance.js'

const now = new Date(2026, 11, 25, 23, 30) // 25 de dezembro, tarde da noite
const tx = (data, tipo, valor) => ({ data, tipo, valor })

// Imita a API, que soma todos os lançamentos sem olhar a data.
const apiBalance = list => list.reduce((acc, t) => acc + (t.tipo === 'RECEITA' ? 1 : -1) * Number(t.valor), 0)
const statement = (list, date = now, saldo = apiBalance(list)) => monthStatement(list, saldo, date)

// Em centavos, a conta mostrada na tela precisa fechar exata.
const cents = value => Math.round(value * 100)
function assertCloses(s) {
  assert.equal(cents(s.opening) + cents(s.income) - cents(s.expense), cents(s.current))
  assert.equal(cents(s.current) + cents(s.future), cents(s.forecast))
  assert.equal(s.days[s.today - 1].balance, s.current)
  assert.equal(s.days.at(-1).balance, s.forecast)
}

const sample = [
  tx('2027-01-05', 'DESPESA', 700),
  tx('2026-12-30', 'RECEITA', 200),
  tx('2026-12-28', 'DESPESA', 94.9),
  tx('2026-12-25', 'DESPESA', 50),
  tx('2026-12-20', 'RECEITA', 3000),
  tx('2026-12-01', 'DESPESA', 1100),
  tx('2026-11-30', 'RECEITA', 640),
]

test('separa o saldo de hoje do previsto no fim do mês', () => {
  const s = statement(sample)
  assert.equal(s.opening, 640)
  assert.equal(s.income, 3000)
  assert.equal(s.expense, 1150)
  assert.equal(s.current, 2490)
  assert.equal(s.future, 105.1)
  assert.equal(s.forecast, 2595.1)
  assertCloses(s)
})

test('lançamento de hoje conta no saldo e o de amanhã não', () => {
  const s = statement([tx('2026-12-26', 'DESPESA', 30), tx('2026-12-25', 'RECEITA', 100)])
  assert.equal(s.current, 100)
  assert.equal(s.forecast, 70)
})

test('sem lançamento futuro no mês, não há previsão separada', () => {
  const s = statement([tx('2027-01-05', 'DESPESA', 700), tx('2026-12-10', 'RECEITA', 500)])
  assert.equal(s.hasFuture, false)
  assert.equal(s.current, 500)
  assert.equal(s.forecast, 500)
})

test('futuros que se anulam ainda aparecem como futuros', () => {
  const s = statement([tx('2026-12-28', 'RECEITA', 80), tx('2026-12-29', 'DESPESA', 80)])
  assert.equal(s.hasFuture, true)
  assert.equal(s.future, 0)
})

test('centavos não acumulam erro e valores em texto funcionam', () => {
  const s = statement(Array.from({ length: 10 }, () => tx('2026-12-02', 'RECEITA', '0.10')))
  assert.equal(s.current, 1)
  assertCloses(s)
})

test('saldo negativo hoje pode voltar a positivo no fim do mês', () => {
  const s = statement([tx('2026-12-30', 'RECEITA', 500), tx('2026-12-10', 'DESPESA', 280)])
  assert.equal(s.current, -280)
  assert.equal(s.forecast, 220)
  assertCloses(s)
})

test('fecha no primeiro dia, no último dia, em fevereiro e sem lançamentos', () => {
  for (const date of [new Date(2026, 11, 1), new Date(2026, 11, 31), new Date(2028, 1, 29)]) assertCloses(statement(sample, date))
  assert.equal(statement(sample, new Date(2028, 1, 29)).days.length, 29)
  assert.equal(statement([]).current, 0)
  assert.equal(statement([], now, undefined).current, 0)
})

test('separa últimos e próximos, com o mais próximo primeiro', () => {
  const { past, upcoming } = splitByToday(sample, now)
  assert.deepEqual(upcoming.map(t => t.data), ['2026-12-28', '2026-12-30', '2027-01-05'])
  assert.equal(past[0].data, '2026-12-25')
  assert.equal(past.length + upcoming.length, sample.length)
})

test('filtro de futuras mostra só o que vem depois de hoje, inclusive no ano seguinte', () => {
  assert.deepEqual(inPeriod(sample, 'future', now).map(t => t.data), ['2026-12-28', '2026-12-30', '2027-01-05'])
})

test('compara com o mês passado até o mesmo dia', () => {
  const list = [tx('2026-11-30', 'DESPESA', 5), tx('2026-11-25', 'DESPESA', 20), tx('2026-11-02', 'RECEITA', 900)]
  assert.deepEqual(lastMonthExpense(list, now), { date: '2026-11-25', total: 20 })
  // 31 de dezembro compara com 30 de novembro, e janeiro volta para dezembro do ano anterior.
  assert.deepEqual(lastMonthExpense(list, new Date(2026, 11, 31)), { date: '2026-11-30', total: 25 })
  assert.equal(lastMonthExpense([tx('2026-12-09', 'DESPESA', 7)], new Date(2027, 0, 9)).date, '2026-12-09')
  assert.equal(lastMonthExpense([], now), null)
})

test('o aviso de gasto maior que o recebido ignora datas futuras', () => {
  const ids = list => buildAlerts({ budgets: [], monthTransactions: list }).map(a => a.id)
  assert.deepEqual(ids([tx('2999-01-01', 'DESPESA', 100)]), [])
  assert.deepEqual(ids([tx('2000-01-01', 'DESPESA', 100)]), ['month-negative'])
})
