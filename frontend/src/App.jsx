import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import Feedback from './components/ui/Feedback'
import { getToken, startDemo } from './utils/session'
import Login from './pages/Login'

// lazy: o navegador só baixa cada tela quando ela é aberta.
const Register = lazy(() => import('./pages/Register'))
const VerifyPhone = lazy(() => import('./pages/VerifyPhone'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Terms = lazy(() => import('./pages/Terms'))
const DashboardLayout = lazy(() => import('./components/DashboardLayout'))

// Isto só melhora a navegação. Quem protege os dados de verdade é a API.
function PrivateRoute() {
  return getToken() ? <Outlet /> : <Navigate to="/login" replace />
}

// Link direto para a demonstração: /demo
function Demo() {
  startDemo()
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<div className="loading">Carregando...</div>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-phone" element={<VerifyPhone />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route element={<PrivateRoute />}>
              <Route path="/dashboard/*" element={<DashboardLayout />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
        <Feedback />
      </BrowserRouter>
    </ErrorBoundary>
  )
}
