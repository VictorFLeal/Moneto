import { NavLink } from 'react-router-dom'
import {
  ArrowLeftRight, Bell, Building2, CalendarDays, ChartColumn, LayoutDashboard, Lock, MessageCircle,
  PiggyBank, Settings, Target, TrendingDown, X,
} from 'lucide-react'
import Logo from './ui/Logo'
import { toast } from './ui/notify'
import { getUser } from '../utils/session'

const PRO = ['pro', 'business']

const groups = [
  { items: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Início', end: true },
    { to: '/dashboard/transactions', icon: ArrowLeftRight, label: 'Transações' },
    { to: '/dashboard/reports', icon: ChartColumn, label: 'Relatórios' },
    { to: '/dashboard/calendar', icon: CalendarDays, label: 'Calendário' },
  ] },
  { title: 'Planejamento', items: [
    { to: '/dashboard/goals', icon: Target, label: 'Metas' },
    { to: '/dashboard/reservas', icon: PiggyBank, label: 'Cofrinho' },
    { to: '/dashboard/debts', icon: TrendingDown, label: 'Dívidas', plans: PRO, plan: 'Pro' },
  ] },
  { title: 'Mais', items: [
    { to: '/dashboard/chat', icon: MessageCircle, label: 'Assistente', plans: PRO, plan: 'Pro' },
    { to: '/dashboard/business', icon: Building2, label: 'Modo Empresa', plans: ['business'], plan: 'Business' },
    { to: '/dashboard/notifications', icon: Bell, label: 'Avisos' },
    { to: '/dashboard/settings', icon: Settings, label: 'Configurações' },
  ] },
]

export default function Sidebar({ open, onClose }) {
  const user = getUser()
  const plano = user.plano || 'start'

  function handleClick(event, item) {
    if (item.plans && !item.plans.includes(plano)) {
      event.preventDefault()
      toast.info(`${item.label} faz parte do plano ${item.plan}`, { label: 'Ver planos', to: '/dashboard/settings#plano', onClick: onClose })
      return
    }
    onClose()
  }

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <Logo />
        <button type="button" className="icon-btn only-mobile" onClick={onClose} aria-label="Fechar menu"><X size={18} /></button>
      </div>

      <nav className="sidebar-nav" aria-label="Menu principal">
        {groups.map((group, i) => (
          <div key={group.title || i} className="nav-group">
            {group.title && <div className="nav-title">{group.title}</div>}
            {group.items.map(item => {
              const locked = item.plans && !item.plans.includes(plano)
              const Icon = item.icon
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className="nav-item" onClick={e => handleClick(e, item)}>
                  <Icon size={18} />
                  <span>{item.label}</span>
                  {locked && <Lock size={14} className="nav-lock" aria-label={`Plano ${item.plan}`} />}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-user">
        <span className="avatar">{(user.nome || 'U').charAt(0).toUpperCase()}</span>
        <div className="sidebar-user-info">
          <strong>{user.nome || 'Usuário'}</strong>
          <span>Plano {plano.charAt(0).toUpperCase() + plano.slice(1)}</span>
        </div>
      </div>
    </aside>
  )
}
