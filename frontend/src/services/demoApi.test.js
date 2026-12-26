import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemoDb, handleDemoRequest } from './demoApi.js'
import { monthStatement } from '../utils/finance.js'
import { simulatePlan } from '../utils/debts.js'

const now = new Date(2026, 11, 25)
const api = (db, at = now) => (method, url, body) => handleDemoRequest(db, { method, url, body }, at)

test('os dados têm a data de hoje como base, em qualquer dia do ano', () => {
  for (const at of [new Date(2026, 0, 1), new Date(2027, 1, 28), new Date(2028, 1, 29), new Date(2026, 11, 31)]) {
    const call = api(createDemoDb(at), at)
    const { saldo } = call('GET', '/transactions/summary')
    const list = call('GET', '/transactions')
    const month = monthStatement(list, saldo, at)
    assert.ok(list.length > 25)
    assert.ok(month.current > 0, `saldo positivo em ${at}`)
    assert.ok(list.every(t => /^\d{4}-\d{2}-\d{2}$/.test(t.data)))
  }
})

test('transação: criar, editar e excluir muda o resumo', () => {
  const call = api(createDemoDb(now))
  const before = call('GET', '/transactions/summary').saldo
  const tx = call('POST', '/transactions', { descricao: 'Pão', valor: 10.1, tipo: 'DESPESA', categoria: 'alimentação', data: '2026-12-25' })
  assert.equal(tx.categoria, 'Alimentação')
  assert.equal(call('GET', '/transactions/summary').saldo, Math.round((before - 10.1) * 100) / 100)
  call('PUT', `/transactions/${tx.id}`, { ...tx, valor: 20 })
  assert.equal(call('GET', '/transactions/summary').saldo, Math.round((before - 20) * 100) / 100)
  call('DELETE', `/transactions/${tx.id}`)
  assert.equal(call('GET', '/transactions/summary').saldo, before)
})

test('ganho fixo entra uma vez por mês e aparece na previsão', () => {
  const call = api(createDemoDb(now))
  call('GET', '/transactions')
  const salaries = call('GET', '/transactions').filter(t => t.descricao === 'Salário' && t.data.startsWith('2026-12'))
  assert.deepEqual(salaries.map(t => t.data), ['2026-12-07'])
  assert.equal(call('GET', '/recurring-incomes/upcoming')[0].data, '2027-01-07')
})

test('cofrinho soma, retira e recusa valor maior que o saldo', () => {
  const call = api(createDemoDb(now))
  const { id } = call('GET', '/reserves')[0]
  assert.equal(call('POST', `/reserves/${id}/deposit?valor=100.5`).valorAtual, 2600.5)
  assert.equal(call('POST', `/reserves/${id}/withdraw?valor=0.5`).valorAtual, 2600)
  assert.throws(() => call('POST', `/reserves/${id}/withdraw?valor=9999`), /maior que o saldo/)
  assert.equal(call('PUT', `/reserves/${id}`, { nome: 'Nova', categoria: 'Outros', meta: 1 }).valorAtual, 2600)
})

test('meta alcançada fica concluída', () => {
  const call = api(createDemoDb(now))
  const goal = call('GET', '/goals')[0]
  assert.equal(call('POST', `/goals/${goal.id}/add-value`, { valor: 99999 }).status, 'concluida')
})

test('orçamento: sem repetir categoria, e a padrão só perde o limite', () => {
  const call = api(createDemoDb(now))
  const budget = call('GET', '/budgets')[0]
  assert.throws(() => call('POST', '/budgets', { categoria: 'alimentação', limite: 1 }), /Já existe/)
  assert.equal(call('PUT', `/budgets/${budget.id}`, { categoria: budget.categoria, limite: 500 }).limite, 500)
  call('DELETE', `/budgets/${budget.id}`)
  assert.equal(call('GET', '/budgets')[0].limite, 0)
})

test('o plano libera ou bloqueia telas, como na API', () => {
  const call = api(createDemoDb(now))
  assert.equal(call('GET', '/business/summary').lucro, 3048)
  call('PUT', '/settings', { plano: 'start' })
  assert.throws(() => call('GET', '/debts'), { status: 403 })
  assert.throws(() => call('GET', '/business/entries'), { status: 403 })
  assert.ok(call('GET', '/transactions').every(t => t.data >= '2026-12-01'))
})

test('rota desconhecida e troca de senha são recusadas', () => {
  const call = api(createDemoDb(now))
  assert.throws(() => call('GET', '/nada'), { status: 404 })
  assert.throws(() => call('PUT', '/settings', { senhaAtual: 'a', novaSenha: 'b' }), { status: 400 })
})

test('na demonstração, a Avalanche paga menos juros que a Bola de Neve', () => {
  const debts = api(createDemoDb(now))('GET', '/debts')
    .filter(d => d.status === 'ativa')
    .map(d => ({ id: d.id, total: d.valorTotal, paid: d.valorPago, rate: d.taxaJuros, minPayment: d.pagamentoMinimo }))
  for (const extra of [0, 200]) {
    assert.ok(simulatePlan(debts, 'avalanche', extra).interest < simulatePlan(debts, 'snowball', extra).interest)
  }
})
