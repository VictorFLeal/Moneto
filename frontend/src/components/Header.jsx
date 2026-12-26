import { useLocation } from 'react-router-dom'
import { Menu, Plus } from 'lucide-react'
import { formatMonth } from '../utils/format'

const titles = {
  '/dashboard/chat': 'Assistente',
  '/dashboard/transactions': 'Transações',
  '/dashboard/goals': 'Metas',
  '/dashboard/reservas': 'Cofrinho',
  '/dashboard/reports': 'Relatórios',
  '/dashboard/calendar': 'Calendário',
  '/dashboard/notifications': 'Avisos',
  '/dashboard/settings': 'Configurações',
  '/dashboard/debts': 'Dívidas',
  '/dashboard/business': 'Modo Empresa',
}

export default function Header({ onAddTx, onMenuClick }) {
  const { pathname } = useLocation()
  const title = titles[pathname] || formatMonth()

  return (
    <header className="app-header">
      <button type="button" className="icon-btn only-mobile" onClick={onMenuClick} aria-label="Abrir menu"><Menu size={18} /></button>
      <h1>{title}</h1>
      <button type="button" className="btn btn-primary" onClick={onAddTx}>
        <Plus size={18} /> <span className="hide-mobile">Nova transação</span>
      </button>
    </header>
  )
}
