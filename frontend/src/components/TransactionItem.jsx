import CategoryIcon from './ui/CategoryIcon'
import { formatDate, formatMoney } from '../utils/format'

const origins = { whatsapp: 'WhatsApp', recorrente: 'Ganho fixo' }

export default function TransactionItem({ transaction: t, children }) {
  const income = t.tipo === 'RECEITA'
  const details = [t.categoria, formatDate(t.data), origins[t.origem]].filter(Boolean)

  return (
    <li className="tx-item">
      <CategoryIcon name={t.categoria} />
      <div className="tx-info">
        <strong>{t.descricao}</strong>
        <span>{details.join(' · ')}</span>
      </div>
      <span className={`tx-amount ${income ? 'positive' : ''}`}>{income ? '+' : '−'} {formatMoney(t.valor)}</span>
      {children}
    </li>
  )
}
