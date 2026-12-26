import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import { getBudgets, getGoals, getTransactions } from '../../services/api'
import { buildAlerts, inPeriod } from '../../utils/finance'

export default function Notifications() {
  const [alerts, setAlerts] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all([getBudgets(), getTransactions(), getGoals()])
      .then(([budgets, transactions, goals]) => setAlerts(buildAlerts({
        budgets: budgets.data || [],
        monthTransactions: inPeriod(transactions.data || [], 'month'),
        goals: goals.data || [],
      })))
      .catch(() => setFailed(true))
  }, [])

  if (failed) return <div className="empty"><strong>Não foi possível carregar os avisos.</strong></div>
  if (!alerts) return <div className="loading">Carregando...</div>

  if (alerts.length === 0) {
    return (
      <div className="card empty">
        <strong>Tudo em ordem</strong>
        <span>Você verá um aviso aqui quando um orçamento estiver perto do limite ou uma meta estiver para vencer.</span>
      </div>
    )
  }

  return (
    <div className="stack">
      {alerts.map(a => (
        <Link key={a.id} to={a.to} className={`alert ${a.level}`}>
          <CircleAlert size={18} />
          <span><strong>{a.title}.</strong> {a.body}</span>
        </Link>
      ))}
    </div>
  )
}
