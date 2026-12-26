import { todayISO } from '../utils/format.js'

// Imita a API para a demonstração: mesmas rotas e respostas, com dados fictícios.
// Só funções puras: recebem o "banco" (db) e alteram ele. Quem guarda no navegador é o demo.js.

const PLANS = [
  ['start', 'MONETO Start', 'R$ 0', 'Comece gratuitamente e sinta o valor', 'Gratuito', '#4af0c4',
    ['Cadastro de receitas e despesas', 'Dashboard simples', 'Categorias padrão', 'Até 30 lançamentos por mês'],
    ['Sem IA', 'Sem WhatsApp', 'Sem relatórios avançados']],
  ['essencial', 'MONETO Essencial', 'R$ 44,90', 'Organização financeira sem complicação', 'Mais acessível', '#60a5fa',
    ['Receitas e despesas ilimitadas', 'Dashboard completo', 'Metas financeiras', 'Calendário financeiro', 'Notificações básicas'],
    ['Sem IA avançada', 'Sem WhatsApp automático']],
  ['pro', 'MONETO Pro', 'R$ 59,90', 'Controle financeiro inteligente com recursos avançados', 'Principal', '#8b5cf6',
    ['Tudo do Essencial', 'Insights com IA', 'Relatórios avançados', 'Categorias personalizadas', 'Modo sair das dívidas', 'Alertas inteligentes'],
    ['Sem módulo empresarial']],
  ['business', 'MONETO Business', 'R$ 89,90', 'Gestão financeira para negócios e autônomos', 'Empresas', '#f59e0b',
    ['Tudo do Pro', 'Controle por empresa', 'Relatórios de negócio', 'Visão de fluxo de caixa', 'Múltiplos usuários', 'Organização empresarial'],
    ['Plano voltado para empresas']],
].map(([planId, nome, preco, descricao, tag, cor, features, limits], i) => (
  { id: i + 1, planId, nome, preco, periodo: '/ mês', descricao, tag, cor, highlight: planId === 'pro', features, limits }
))

const EXPENSE_CATEGORIES = ['Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Educação', 'Lazer', 'Tecnologia', 'Vestuário', 'Outros']
const INCOME_CATEGORIES = ['Salário', 'Freelance']
const START_LIMIT = 30

// dia, descrição, valor em cada mês (do mais antigo ao atual), tipo, categoria, conta fixa?
const MONTHLY = [
  [3, 'Mercado', [312.4, 298.15, 341.9, 356.7], 'DESPESA', 'Alimentação'],
  [4, 'Uber', [28.9, 24.5, 31.2, 26.8], 'DESPESA', 'Transporte'],
  [8, 'Combustível', [120, 110, 130, 125], 'DESPESA', 'Transporte'],
  [10, 'Aluguel', [1150, 1150, 1150, 1150], 'DESPESA', 'Moradia', true],
  [12, 'Farmácia', [46.3, 89.5, 32.9, 64.2], 'DESPESA', 'Saúde'],
  [13, 'Cinema', [64, 58, 72, 64], 'DESPESA', 'Lazer'],
  [15, 'Internet', [94.9, 94.9, 94.9, 94.9], 'DESPESA', 'Moradia', true],
  [17, 'Site para cliente', [650, 900, 450, 700], 'RECEITA', 'Freelance'],
  [18, 'Mercado', [241.6, 274.3, 226.85, 263.4], 'DESPESA', 'Alimentação'],
  [20, 'Curso de inglês', [180, 180, 180, 180], 'DESPESA', 'Educação', true],
  [23, 'Restaurante', [78.5, 92, 84.9, 88], 'DESPESA', 'Alimentação'],
]

const monthStart = (now, offset) => new Date(now.getFullYear(), now.getMonth() + offset, 1)
const lastDay = date => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
const onDay = (month, day) => todayISO(new Date(month.getFullYear(), month.getMonth(), Math.min(day, lastDay(month))))
const inDays = (now, days) => todayISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days))
const round = value => Math.round(value * 100) / 100
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()

export function createDemoDb(now = new Date()) {
  let id = 0
  const withIds = list => list.map(item => ({ id: ++id, ...item }))
  const today = todayISO(now)

  const transactions = [-3, -2, -1, 0].flatMap((offset, i) => MONTHLY
    // Do mês atual, só as contas fixas aparecem como lançamentos futuros.
    .filter(([day, , , , , fixa]) => fixa || onDay(monthStart(now, offset), day) <= today)
    .map(([day, descricao, valores, tipo, categoria]) => ({
      descricao, valor: valores[i], tipo, categoria, data: onDay(monthStart(now, offset), day), origem: 'manual',
    })))

  const salary = { descricao: 'Salário', valor: 2600, categoria: 'Salário', regraLancamento: 'QUINTO_DIA_UTIL', diaFixo: null, ativo: true }
  for (const offset of [-3, -2, -1]) transactions.push(incomeTransaction(salary, monthStart(now, offset)))

  const db = {
    settings: {
      nome: 'Visitante', sobrenome: 'Moneto', email: 'visitante@exemplo.com', telefone: '5500900000000',
      telefoneVerificado: true, perfil: 'individual', plano: 'business',
      notificacoes: { app: true, whatsapp: true, alertasOrcamento: true, relatorioSemanal: false },
    },
    transactions: withIds(transactions),
    recurring: withIds([salary]),
    categories: withIds([
      ...EXPENSE_CATEGORIES.map(nome => ({ nome, tipo: 'DESPESA', icone: null, padrao: true })),
      ...INCOME_CATEGORIES.map(nome => ({ nome, tipo: 'RECEITA', icone: null, padrao: true })),
    ]),
    budgets: withIds(EXPENSE_CATEGORIES.map(categoria => ({
      categoria, icone: null,
      limite: { Alimentação: 800, Transporte: 300, Moradia: 1300, Saúde: 200, Educação: 250, Lazer: 150 }[categoria] || 0,
    }))),
    goals: withIds([
      { titulo: 'Notebook novo', icone: null, valorMeta: 5000, valorAtual: 3200, prazo: inDays(now, 120), status: 'ativa' },
      { titulo: 'Intercâmbio', icone: null, valorMeta: 15000, valorAtual: 2100, prazo: inDays(now, 400), status: 'ativa' },
    ]),
    reserves: withIds([
      { nome: 'Reserva de emergência', categoria: 'Emergência', valorAtual: 2500, meta: 6000 },
      { nome: 'Viagem', categoria: 'Viagem', valorAtual: 900, meta: 4000 },
    ]),
    debts: withIds([
      // A menor dívida tem o menor juro, para cada estratégia dar um resultado diferente.
      { nome: 'Cartão', valorTotal: 2800, valorPago: 600, taxaJuros: 8, pagamentoMinimo: 230, vencimento: 'Dia 10', status: 'ativa' },
      { nome: 'Empréstimo', valorTotal: 3000, valorPago: 1200, taxaJuros: 2.5, pagamentoMinimo: 200, vencimento: 'Dia 15', status: 'ativa' },
      { nome: 'Celular', valorTotal: 1200, valorPago: 300, taxaJuros: 1, pagamentoMinimo: 100, vencimento: 'Dia 20', status: 'ativa' },
      { nome: 'Notebook', valorTotal: 900, valorPago: 900, taxaJuros: 0, pagamentoMinimo: 150, vencimento: 'Dia 5', status: 'quitada' },
    ]),
    business: withIds([
      { descricao: 'Site institucional', tipo: 'RECEITA', categoria: 'Serviços', valor: 2800, data: inDays(now, -12), vencimento: inDays(now, -5), status: 'recebido' },
      { descricao: 'Manutenção mensal', tipo: 'RECEITA', categoria: 'Serviços', valor: 450, data: inDays(now, -3), vencimento: inDays(now, 7), status: 'pendente' },
      { descricao: 'Hospedagem', tipo: 'DESPESA', categoria: 'Software', valor: 120, data: inDays(now, -8), vencimento: inDays(now, -8), status: 'pago' },
      { descricao: 'DAS', tipo: 'IMPOSTO', categoria: 'Impostos', valor: 82, data: inDays(now, -2), vencimento: inDays(now, 10), status: 'pendente' },
    ]),
  }
  return { ...db, nextId: id + 1 }
}

// ── Ganhos fixos: mesma regra do RecurringIncomeService ──
function launchDate(month, income) {
  if (income.regraLancamento === 'DIA_FIXO') return onDay(month, Math.max(1, income.diaFixo || 5))
  let businessDays = 0
  for (let day = 1; ; day += 1) {
    const weekday = new Date(month.getFullYear(), month.getMonth(), day).getDay()
    if (weekday !== 0 && weekday !== 6) businessDays += 1
    if (businessDays === 5) return onDay(month, day)
  }
}

const incomeTransaction = (income, month) => ({
  descricao: income.descricao, valor: income.valor, tipo: 'RECEITA', categoria: income.categoria,
  data: launchDate(month, income), origem: 'recorrente',
})

function launchIncomes(db, now) {
  const month = todayISO(now).slice(0, 7)
  for (const income of db.recurring.filter(i => i.ativo)) {
    const tx = incomeTransaction(income, monthStart(now, 0))
    const exists = db.transactions.some(t => t.origem === 'recorrente' && t.descricao === tx.descricao && t.data.startsWith(month))
    if (tx.data <= todayISO(now) && !exists) insert(db, 'transactions', tx)
  }
}

function upcomingIncomes(db, now) {
  return Array.from({ length: 13 }, (_, i) => monthStart(now, i))
    .flatMap(month => db.recurring.filter(i => i.ativo).map(income => {
      const { descricao, valor, categoria, data } = incomeTransaction(income, month)
      return { descricao, valor, categoria, data }
    }))
    .filter(income => income.data > todayISO(now))
    .sort((a, b) => a.data.localeCompare(b.data))
}

// ── Operações comuns ──
export class DemoError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const fail = (message, status = 400) => { throw new DemoError(status, message) }

function insert(db, table, item) {
  const created = { ...item, id: db.nextId++ }
  db[table].push(created)
  return created
}

function find(db, table, id) {
  return db[table].find(item => item.id === Number(id)) || fail('Registro não encontrado.', 404)
}

function requirePlan(db, plans, message) {
  if (!plans.includes(db.settings.plano)) fail(message, 403)
}

const positive = value => (Number(value) > 0 ? Number(value) : fail('O valor precisa ser maior que zero.'))

// Reaproveita a categoria que já existe, sem diferenciar maiúsculas, ou cria uma nova.
function categoryName(db, nome, tipo) {
  const name = String(nome || '').trim() || fail('Categoria é obrigatória.')
  const existing = db.categories.find(c => same(c.nome, name))
  return (existing || insert(db, 'categories', { nome: name, tipo, icone: null, padrao: false })).nome
}

function toTransaction({ db, body, now }) {
  const tipo = String(body.tipo || 'DESPESA').toUpperCase()
  return {
    descricao: body.descricao, valor: positive(body.valor), tipo, categoria: categoryName(db, body.categoria, tipo),
    data: body.data || todayISO(now), origem: body.origem || 'manual',
  }
}

function toBudget({ db, body, id }) {
  const categoria = categoryName(db, body.categoria, 'DESPESA')
  if (db.budgets.some(b => b.id !== id && same(b.categoria, categoria))) fail('Já existe um orçamento para essa categoria.')
  return { categoria, limite: Number(body.limite) || 0, icone: body.icone || null }
}

function toIncome({ db, body }) {
  return {
    descricao: String(body.descricao || '').trim() || fail('Descrição é obrigatória.'),
    valor: positive(body.valor), categoria: categoryName(db, body.categoria || 'Salário', 'RECEITA'),
    regraLancamento: body.regraLancamento || 'QUINTO_DIA_UTIL', diaFixo: body.diaFixo ?? null, ativo: body.ativo ?? true,
  }
}

const pick = (body, fields) => Object.fromEntries(fields.map(f => [f, body[f] ?? null]))
const toGoal = ({ body }) => pick(body, ['titulo', 'icone', 'valorMeta', 'valorAtual', 'prazo', 'status'])
const toEntry = ({ body }) => pick(body, ['descricao', 'tipo', 'categoria', 'valor', 'data', 'vencimento', 'status'])

// ── Transações e resumos ──
const isStart = db => db.settings.plano === 'start'
const total = (list, tipo) => round(list.filter(t => t.tipo === tipo).reduce((acc, t) => acc + Number(t.valor), 0))
const byDateDesc = (a, b) => String(b.data || '').localeCompare(String(a.data || '')) || b.id - a.id
const thisMonth = (db, now) => db.transactions.filter(t => t.data.startsWith(todayISO(now).slice(0, 7)))

function transactionsSummary(db, now) {
  launchIncomes(db, now)
  const receitas = total(db.transactions, 'RECEITA')
  const despesas = total(db.transactions, 'DESPESA')
  const month = thisMonth(db, now)
  const limits = isStart(db)
    ? {
        limiteLancamentos: START_LIMIT, lancamentosUsados: month.length,
        limiteWhatsapp: 10, whatsappUsado: month.filter(t => t.origem === 'whatsapp').length,
      }
    : { limiteLancamentos: 'ilimitado', limiteWhatsapp: 'ilimitado' }
  return { receitas, despesas, saldo: round(receitas - despesas), plano: db.settings.plano, ...limits }
}

function listTransactions(db, now) {
  launchIncomes(db, now)
  const from = isStart(db) ? onDay(monthStart(now, 0), 1) : ''
  return db.transactions.filter(t => t.data >= from).sort(byDateDesc)
}

function businessSummary(db) {
  const receitas = total(db.business, 'RECEITA')
  const impostos = total(db.business, 'IMPOSTO')
  const despesas = round(total(db.business, 'DESPESA') + impostos)
  const lucro = round(receitas - despesas)
  return { receitas, despesas, impostos, lucro, caixa: lucro, totalRegistros: db.business.length }
}

function updateSettings(db, body) {
  if (body.novaSenha) fail('A demonstração não tem senha para trocar.')
  for (const field of ['nome', 'sobrenome', 'telefone', 'perfil', 'notificacoes']) {
    if (body[field] != null) db.settings[field] = body[field]
  }
  if (PLANS.some(p => p.planId === body.plano)) db.settings.plano = body.plano
  return db.settings
}

// ── Rotas ──
// Listar, criar, editar e excluir são iguais em várias telas; "build" confere e monta cada registro.
function crud(table, build, list = ({ db }) => db[table]) {
  return {
    GET: list,
    POST: ctx => insert(ctx.db, table, build(ctx)),
    PUT: ctx => Object.assign(find(ctx.db, table, ctx.id), build(ctx)),
    DELETE: ({ db, id }) => {
      const item = find(db, table, id)
      db[table] = db[table].filter(other => other !== item)
      return null
    },
  }
}

const reserves = crud('reserves', ({ body }) => ({ ...pick(body, ['nome', 'categoria', 'meta']), valorAtual: Number(body.valorAtual) || 0 }))
const budgets = crud('budgets', toBudget)
const debts = crud('debts', ({ body }) => pick(body, ['nome', 'valorTotal', 'valorPago', 'taxaJuros', 'pagamentoMinimo', 'vencimento', 'status']))
const incomes = crud('recurring', toIncome, ({ db }) => [...db.recurring].sort((a, b) => b.id - a.id))

const routes = {
  settings: { GET: ({ db }) => db.settings, PUT: ({ db, body }) => updateSettings(db, body) },
  plans: { GET: () => PLANS },
  categories: { GET: ({ db }) => [...db.categories].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) },

  transactions: crud('transactions', toTransaction, ({ db, now }) => listTransactions(db, now)),
  'transactions/summary': { GET: ({ db, now }) => transactionsSummary(db, now) },

  budgets: {
    ...budgets,
    // Categoria padrão não some, só fica sem limite.
    DELETE: ctx => {
      const budget = find(ctx.db, 'budgets', ctx.id)
      if (!EXPENSE_CATEGORIES.includes(budget.categoria)) return budgets.DELETE(ctx)
      budget.limite = 0
      return null
    },
  },

  goals: crud('goals', toGoal),
  'goals/add-value': {
    POST: ({ db, id, body }) => {
      const goal = find(db, 'goals', id)
      const value = round(Number(goal.valorAtual) + positive(body.valor))
      const reached = goal.valorMeta > 0 && value >= goal.valorMeta
      return Object.assign(goal, reached ? { valorAtual: goal.valorMeta, status: 'concluida' } : { valorAtual: value })
    },
  },

  reserves: {
    ...reserves,
    // Editar não mexe no saldo guardado.
    PUT: ({ db, id, body }) => Object.assign(find(db, 'reserves', id), pick(body, ['nome', 'categoria', 'meta'])),
  },
  'reserves/deposit': {
    POST: ({ db, id, query }) => {
      const reserve = find(db, 'reserves', id)
      return Object.assign(reserve, { valorAtual: round(reserve.valorAtual + positive(query.valor)) })
    },
  },
  'reserves/withdraw': {
    POST: ({ db, id, query }) => {
      const reserve = find(db, 'reserves', id)
      const value = positive(query.valor)
      if (value > reserve.valorAtual) fail('Não é possível retirar um valor maior que o saldo da reserva.')
      return Object.assign(reserve, { valorAtual: round(reserve.valorAtual - value) })
    },
  },

  'recurring-incomes': incomes,
  'recurring-incomes/upcoming': { GET: ({ db, now }) => upcomingIncomes(db, now) },

  debts: { ...debts, PUT: ({ db, id, body }) => Object.assign(find(db, 'debts', id), pick(body, ['valorPago', 'status'])) },

  'business/entries': crud('business', toEntry, ({ db }) => [...db.business].sort(byDateDesc)),
  'business/summary': { GET: ({ db }) => businessSummary(db) },
}

/** Responde como a API. "/goals/7/add-value" vira a rota "goals/add-value" com id 7. */
export function handleDemoRequest(db, { method, url, body = {} }, now = new Date()) {
  const [path, search] = url.split('?')
  const parts = path.split('/').filter(Boolean)
  const id = Number(parts.find(p => /^\d+$/.test(p)))
  const route = parts.filter(p => !/^\d+$/.test(p)).join('/')

  if (parts[0] === 'transactions' && method === 'POST' && isStart(db) && thisMonth(db, now).length >= START_LIMIT) {
    fail('Seu plano Start permite até 30 lançamentos por mês.', 403)
  }
  if (parts[0] === 'debts') requirePlan(db, ['pro', 'business'], 'Modo sair das dívidas está disponível apenas no plano Pro ou Business.')
  if (parts[0] === 'business') requirePlan(db, ['business'], 'Modo empresa está disponível apenas no plano Business.')

  const handler = routes[route]?.[method] || fail('Isto não está disponível na demonstração.', 404)
  return handler({ db, id, body, now, query: Object.fromEntries(new URLSearchParams(search)) })
}
