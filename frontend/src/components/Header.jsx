import { useLocation } from 'react-router-dom'
import { Menu, Plus } from 'lucide-react'
import { getUser } from '../utils/session'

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

function greeting() {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) return 'Bom dia'
  if (hour >= 12 && hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export default function Header({ onAddTx, onMenuClick }) {
  const { pathname } = useLocation()
  const { nome } = getUser()
  const title = titles[pathname] || (nome ? `${greeting()}, ${nome}` : greeting())

  return (
    <header className="app-header">
      <button type="button" className="icon-btn only-mobile" onClick={onMenuClick} aria-label="Abrir menu"><Menu size={20} /></button>
      <h1>{title}</h1>
      <button type="button" className="btn btn-primary" onClick={onAddTx}>
        <Plus size={18} /> <span className="hide-mobile">Nova transação</span>
      </button>
    </header>
  )
}
