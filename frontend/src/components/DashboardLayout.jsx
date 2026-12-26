import { lazy, Suspense, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import ErrorBoundary from './ErrorBoundary'
import Header from './Header'
import Sidebar from './Sidebar'
import TransactionModal from './TransactionModal'
import Dashboard from '../pages/dashboard/Dashboard'
import { clearSession, isDemo } from '../utils/session'

const Chat = lazy(() => import('../pages/dashboard/Chat'))
const Transactions = lazy(() => import('../pages/dashboard/Transactions'))
const Goals = lazy(() => import('../pages/dashboard/Goals'))
const Reports = lazy(() => import('../pages/dashboard/Reports'))
const Calendar = lazy(() => import('../pages/dashboard/Calendar'))
const Notifications = lazy(() => import('../pages/dashboard/Notifications'))
const Settings = lazy(() => import('../pages/dashboard/Settings'))
const Debts = lazy(() => import('../pages/dashboard/Debts'))
const Business = lazy(() => import('../pages/dashboard/Business'))
const Reservas = lazy(() => import('../pages/dashboard/Reservas'))

function DemoBar() {
  const navigate = useNavigate()

  function leave() {
    clearSession()
    navigate('/login')
  }

  return (
    <div className="demo-bar">
      <span><strong>Demonstração</strong> com dados fictícios. O que você mudar some ao fechar a aba.</span>
      <button type="button" className="btn btn-ghost" onClick={leave}>Sair</button>
    </div>
  )
}

export default function DashboardLayout() {
  const location = useLocation()
  const [modalOpen, setModalOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  // Mudar a key remonta a tela, e ela busca os dados de novo depois de um lançamento.
  const [version, setVersion] = useState(0)

  const addTransaction = () => setModalOpen(true)

  return (
    <div className="app-shell">
      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="app-main">
        {isDemo() && <DemoBar />}
        <Header onAddTx={addTransaction} onMenuClick={() => setMenuOpen(true)} />
        <main className="app-content">
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<div className="loading">Carregando...</div>}>
              <Routes key={version}>
                <Route index element={<Dashboard onAddTx={addTransaction} />} />
                <Route path="chat" element={<Chat />} />
                <Route path="transactions" element={<Transactions onAddTx={addTransaction} />} />
                <Route path="goals" element={<Goals />} />
                <Route path="reservas" element={<Reservas />} />
                <Route path="reports" element={<Reports />} />
                <Route path="calendar" element={<Calendar />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="settings" element={<Settings />} />
                <Route path="debts" element={<Debts />} />
                <Route path="business" element={<Business />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {modalOpen && (
        <TransactionModal onClose={() => setModalOpen(false)} onSuccess={() => setVersion(v => v + 1)} />
      )}
    </div>
  )
}
