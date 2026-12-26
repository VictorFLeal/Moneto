import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import { getBudgets, getReserves, getSummary, getTransactions } from '../../services/api'
import BalanceChart from '../../components/BalanceChart'
import TransactionItem from '../../components/TransactionItem'
import Progress from '../../components/ui/Progress'
import { budgetUsage, buildAlerts, expensesByCategory, inPeriod, monthStatement, sum, topCategories } from '../../utils/finance'
import { formatBalance, formatMoney, formatPercent } from '../../utils/format'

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
        <strong>Não foi possível carregar seus dados</strong>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Tentar de novo</button>
      </div>
    )
  }
  if (!data) return <div className="loading">Carregando...</div>

  const month = inPeriod(data.transactions, 'month')
  const receitas = sum(month, 'RECEITA')
  const despesas = sum(month, 'DESPESA')
  const categories = topCategories(expensesByCategory(month))
  const saldo = Number(data.summary.saldo || 0)
  const statement = monthStatement(data.transactions, saldo)
  const usage = budgetUsage(data.budgets, month).slice(0, 4)
  const alerts = buildAlerts({ budgets: data.budgets, monthTransactions: month }).slice(0, 2)
  const reserved = data.reserves.reduce((total, r) => total + Number(r.valorAtual || 0), 0)

  return (
    <div className="stack">
      <section className="balance card">
        <div className="statement">
          <dl className="ledger">
            <div><dt>Saldo anterior</dt><dd>{formatBalance(statement.opening)}</dd></div>
            <div><dt>Entrou no mês</dt><dd className="positive">+ {formatMoney(receitas)}</dd></div>
            <div><dt>Saiu no mês</dt><dd>− {formatMoney(despesas)}</dd></div>
            {statement.later !== 0 && <div><dt>Próximos meses</dt><dd>{formatBalance(statement.later)}</dd></div>}
            <div className="closing balance-total"><dt>Saldo atual</dt><dd className={saldo < 0 ? 'negative' : ''}>{formatBalance(saldo)}</dd></div>
          </dl>
          <Link to="/dashboard/reservas" className="reserve"><span>No cofrinho</span><span className="num">{formatMoney(reserved)}</span></Link>
        </div>
        {month.length === 0 && statement.opening === 0
          ? <p className="empty">O saldo dia a dia aparece aqui depois do primeiro lançamento do mês</p>
          : <BalanceChart opening={statement.opening} days={statement.days} today={statement.today} />}
      </section>

      {alerts.map(a => (
        <Link key={a.id} to={a.to} className={`alert ${a.level}`}>
          <CircleAlert size={18} />
          <span><strong>{a.title}</strong> {a.body}</span>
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
              <span>Registre seu primeiro gasto ou recebimento</span>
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
            {categories.length === 0 && <p className="text-muted">Sem gastos neste mês</p>}
            {categories.length > 0 && (
              <dl className="ledger">
                {categories.map(c => (
                  <div key={c.categoria}><dt>{c.categoria}</dt><dd>{formatMoney(c.total)} <small>{formatPercent(c.total, despesas)}%</small></dd></div>
                ))}
                <div className="closing"><dt>Total gasto</dt><dd>{formatMoney(despesas)} <small>100%</small></dd></div>
              </dl>
            )}
          </section>

          <section className="card">
            <div className="card-header"><h2>Orçamento do mês</h2><Link to="/dashboard/settings" className="link">Editar</Link></div>
            {usage.length === 0 && <p className="text-muted">Defina um limite por categoria para acompanhar aqui</p>}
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
