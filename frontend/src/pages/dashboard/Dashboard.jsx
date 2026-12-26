import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, CircleAlert } from 'lucide-react'
import { getBudgets, getReserves, getSummary, getTransactions } from '../../services/api'
import TransactionItem from '../../components/TransactionItem'
import Progress from '../../components/ui/Progress'
import { budgetUsage, buildAlerts, expensesByCategory, inPeriod, sum } from '../../utils/finance'
import { formatMoney, formatPercent } from '../../utils/format'

export default function Dashboard({ onAddTx }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Os quatro pedidos saem juntos, então a tela espera só o mais lento.
    Promise.all([getSummary(), getTransactions(), getReserves(), getBudgets()])
      .then(([summary, transactions, reserves, budgets]) => setData({
        summary: summary.data,
        transactions: transactions.data || [],
        reserves: reserves.data || [],
        budgets: budgets.data || [],
      }))
      .catch(() => setFailed(true))
  }, [])

  if (failed) {
    return (
      <div className="empty">
        <strong>Não foi possível carregar seus dados.</strong>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Tentar de novo</button>
      </div>
    )
  }
  if (!data) return <div className="loading">Carregando...</div>

  const month = inPeriod(data.transactions, 'month')
  const receitas = sum(month, 'RECEITA')
  const despesas = sum(month, 'DESPESA')
  const categories = expensesByCategory(month).slice(0, 5)
  const usage = budgetUsage(data.budgets, month).slice(0, 4)
  const alerts = buildAlerts({ budgets: data.budgets, monthTransactions: month }).slice(0, 2)
  const reserved = data.reserves.reduce((total, r) => total + Number(r.valorAtual || 0), 0)

  return (
    <div className="stack">
      <section className="balance card">
        <div>
          <span className="label">Saldo atual</span>
          <div className={`balance-value ${data.summary.saldo < 0 ? 'negative' : ''}`}>{formatMoney(data.summary.saldo)}</div>
        </div>
        <dl className="balance-details">
          <div><dt><ArrowDownLeft size={16} className="positive" /> Entrou no mês</dt><dd>{formatMoney(receitas)}</dd></div>
          <div><dt><ArrowUpRight size={16} className="negative" /> Saiu no mês</dt><dd>{formatMoney(despesas)}</dd></div>
          <div><dt>No cofrinho</dt><dd>{formatMoney(reserved)}</dd></div>
        </dl>
      </section>

      {alerts.map(a => (
        <Link key={a.id} to={a.to} className={`alert ${a.level}`}>
          <CircleAlert size={18} />
          <span><strong>{a.title}.</strong> {a.body}</span>
        </Link>
      ))}

      <div className="dashboard-columns">
        <section className="card">
          <div className="card-header">
            <h2>Últimas transações</h2>
            <Link to="/dashboard/transactions" className="link">Ver todas</Link>
          </div>
          {data.transactions.length === 0 ? (
            <div className="empty">
              <strong>Nenhuma transação ainda</strong>
              <span>Registre seu primeiro gasto ou recebimento.</span>
              <button type="button" className="btn btn-primary" onClick={onAddTx}>Adicionar transação</button>
            </div>
          ) : (
            <ul className="tx-list">
              {data.transactions.slice(0, 7).map(t => <TransactionItem key={t.id} transaction={t} />)}
            </ul>
          )}
        </section>

        <div className="stack">
          <section className="card">
            <div className="card-header"><h2>Para onde foi o dinheiro</h2><span className="text-muted">Este mês</span></div>
            {categories.length === 0 && <p className="text-muted">Sem gastos neste mês.</p>}
            {categories.map(c => {
              const percent = formatPercent(c.total, despesas)
              return (
                <div key={c.categoria} className="meter">
                  <div className="meter-label"><span>{c.categoria}</span><span>{formatMoney(c.total)} <small>{percent}%</small></span></div>
                  <Progress label={c.categoria} percent={percent} neutral />
                </div>
              )
            })}
          </section>

          <section className="card">
            <div className="card-header"><h2>Orçamento do mês</h2><Link to="/dashboard/settings" className="link">Editar</Link></div>
            {usage.length === 0 && <p className="text-muted">Defina um limite por categoria para acompanhar aqui.</p>}
            {usage.map(b => (
              <div key={b.id} className="meter">
                <div className="meter-label"><span>{b.categoria}</span><span>{formatMoney(b.gasto)} <small>de {formatMoney(b.limite)}</small></span></div>
                <Progress label={`Orçamento de ${b.categoria}`} percent={b.percent} />
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  )
}
