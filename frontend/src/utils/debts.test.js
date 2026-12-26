import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_MONTHS, interestSaved, orderDebts, simulateMinimum, simulatePlan } from './debts.js'

const debt = (id, total, rate, minPayment, paid = 0) => ({ id, total, rate, minPayment, paid })

test('juro zero: divide o saldo pelo pagamento e não há economia', () => {
  const debts = [debt('a', 1200, 0, 100, 200)]
  const plan = simulatePlan(debts, 'avalanche', 100)
  assert.equal(plan.months, 5)
  assert.equal(plan.interest, 0)
  assert.equal(simulateMinimum(debts).months, 10)
  assert.equal(interestSaved(plan, simulateMinimum(debts)), 0)
})

test('uma dívida: os juros batem com a conta feita à mão', () => {
  // 1000 + 100 - 600 = 500; 500 + 50 = 550, quitados no segundo mês. Juros: 150.
  const plan = simulatePlan([debt('a', 1000, 10, 400)], 'avalanche', 200)
  assert.equal(plan.months, 2)
  assert.equal(plan.interest, 150)
  assert.equal(plan.monthly, 600)
  assert.equal(plan.firstInterest, 100)
  // Só o mínimo: juros de 100 + 70 + 37 + 0,70, porque 7,00 ficam para o quarto mês.
  const minimum = simulateMinimum([debt('a', 1000, 10, 400)])
  assert.equal(minimum.months, 4)
  assert.equal(minimum.interest, 207.7)
  assert.equal(interestSaved(plan, minimum), 57.7)
})

test('várias dívidas: o mínimo de uma quitada passa para a próxima', () => {
  const debts = [debt('a', 200, 0, 100), debt('b', 1000, 0, 100)]
  const plan = simulatePlan(debts, 'snowball')
  // Dois meses pagando 100 + 100; depois os 200 vão para b: faltam 800, mais quatro meses.
  assert.deepEqual(plan.paidOffAt, { a: 2, b: 6 })
  assert.equal(plan.months, 6)
  // Pagando só o mínimo, b continua recebendo 100 por mês.
  assert.equal(simulateMinimum(debts).months, 10)
})

test('a sobra do mês em que uma dívida acaba já entra na próxima', () => {
  const plan = simulatePlan([debt('a', 150, 0, 100), debt('b', 250, 0, 100)], 'snowball')
  assert.deepEqual(plan.paidOffAt, { a: 2, b: 2 })
})

test('Avalanche paga menos juros; Bola de Neve quita a primeira antes', () => {
  const debts = [debt('cara', 5000, 10, 550), debt('pequena', 1000, 1, 50)]
  assert.deepEqual(orderDebts(debts, 'avalanche').map(d => d.id), ['cara', 'pequena'])
  assert.deepEqual(orderDebts(debts, 'snowball').map(d => d.id), ['pequena', 'cara'])

  const avalanche = simulatePlan(debts, 'avalanche', 300)
  const snowball = simulatePlan(debts, 'snowball', 300)
  assert.ok(avalanche.interest < snowball.interest)
  assert.ok(snowball.paidOffAt.pequena < avalanche.paidOffAt.pequena)
})

test('híbrido começa pela menor e segue pelo maior juro', () => {
  const debts = [debt('a', 900, 2, 50), debt('b', 100, 1, 50), debt('c', 5000, 9, 50)]
  assert.deepEqual(orderDebts(debts, 'hibrido').map(d => d.id), ['b', 'c', 'a'])
  assert.deepEqual(orderDebts([], 'hibrido'), [])
})

test('pagamento insuficiente não trava nem inventa prazo ou economia', () => {
  const debts = [debt('a', 1000, 10, 100)] // o mínimo só empata com o juro
  const stuck = simulateMinimum(debts)
  assert.equal(stuck.months, null)
  assert.equal(stuck.interest, null)
  assert.deepEqual(stuck.paidOffAt, {})
  assert.equal(simulatePlan([debt('a', 1000, 1000, 1)], 'avalanche').months, null)
  assert.equal(simulatePlan([debt('a', 1000, 0, 0)], 'avalanche').months, null)

  const plan = simulatePlan(debts, 'avalanche', 100)
  assert.ok(plan.months > 0)
  assert.equal(interestSaved(plan, stuck), null)
})

test('respeita o limite de meses', () => {
  assert.equal(simulatePlan([debt('a', MAX_MONTHS, 0, 1)], 'avalanche').months, MAX_MONTHS)
  assert.equal(simulatePlan([debt('a', MAX_MONTHS + 1, 0, 1)], 'avalanche').months, null)
})

test('sem saldo a pagar, não há meses nem juros', () => {
  assert.equal(simulatePlan([], 'avalanche', 100).months, 0)
  assert.equal(simulatePlan([debt('a', 100, 5, 10, 100)], 'avalanche', 100).interest, 0)
})
