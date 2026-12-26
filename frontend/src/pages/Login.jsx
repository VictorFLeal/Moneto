import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import Logo from '../components/ui/Logo'
import { login } from '../services/api'
import { errorMessage, formatMoney } from '../utils/format'
import { getToken, saveSession } from '../utils/session'

// Dados inventados, só para mostrar o produto. O saldo é somado aqui para a conta sempre fechar.
const exampleOpening = 640
const exampleEntries = [
  { date: '05 dez', name: 'Salário', value: 3200 },
  { date: '10 dez', name: 'Aluguel', value: -1150 },
  { date: '12 dez', name: 'Mercado', value: -486.3 },
  { date: '15 dez', name: 'Internet', value: -94.9 },
]
const STEP_MS = 140

// As linhas entram em sequência, o saldo acompanha a conta e a linha dupla fecha no fim.
// O estado fica só aqui: o formulário não espera nem é redesenhado pela animação.
function ExampleStatement() {
  const [shown, setShown] = useState(() => (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? exampleEntries.length : 0
  ))
  const done = shown === exampleEntries.length

  useEffect(() => {
    if (done) return
    const timer = setTimeout(() => setShown(n => n + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [shown, done])

  const balance = exampleEntries.slice(0, shown).reduce((total, e) => total + e.value, exampleOpening)

  return (
    <figure className="example">
      <figcaption><strong>Extrato de dezembro</strong><span>Exemplo</span></figcaption>
      <dl className="ledger">
        <div><dt><span className="ledger-date" />Saldo anterior</dt><dd>{formatMoney(exampleOpening)}</dd></div>
        {exampleEntries.map((e, i) => (
          <div key={e.name} className={i < shown ? '' : 'waiting'}>
            <dt><span className="ledger-date">{e.date}</span>{e.name}</dt>
            <dd className={e.value > 0 ? 'positive' : ''}>{e.value > 0 ? '+' : '−'} {formatMoney(Math.abs(e.value))}</dd>
          </div>
        ))}
        <div className={`closing balance-total ${done ? '' : 'open'}`}><dt><span className="ledger-date" />Saldo hoje</dt><dd>{formatMoney(balance)}</dd></div>
      </dl>
    </figure>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [visible, setVisible] = useState(false)

  if (getToken()) return <Navigate to="/dashboard" replace />

  const set = field => event => {
    setForm(f => ({ ...f, [field]: event.target.value }))
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    try {
      const res = await login(form)
      saveSession(res.data)
      navigate('/dashboard')
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível conectar. Tente de novo em instantes.'))
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <section className="auth-intro">
        <Logo size={36} />
        <div>
          <h2>Saiba para onde vai o seu dinheiro</h2>
          <p>Registre gastos, defina limites por categoria e acompanhe suas metas em um só lugar</p>
          <ExampleStatement />
        </div>
      </section>

      <main className="auth-form">
        <form onSubmit={handleSubmit}>
          <Logo size={36} className="only-mobile" />
          <h1>Entrar</h1>
          <p className="text-muted">Não tem conta? <Link to="/register" className="link">Criar conta</Link></p>

          <label className="field">
            <span>E-mail</span>
            <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
          </label>

          <div className="field">
            <label htmlFor="password">Senha</label>
            <div className="input-with-action">
              <input id="password" className="input" type={visible ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={set('password')} required />
              <button type="button" className="icon-btn" onClick={() => setVisible(v => !v)} aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}>
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>

          <div className="demo-entry">
            <Link to="/demo" className="btn btn-ghost btn-block">Ver demonstração</Link>
            <p className="text-muted">Sem cadastro, com dados fictícios</p>
          </div>
        </form>
      </main>
    </div>
  )
}
