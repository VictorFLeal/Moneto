import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { login } from '../services/api'
import { errorMessage } from '../utils/format'
import { getToken, saveSession } from '../utils/session'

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
        <span className="logo">Moneto</span>
        <div>
          <h2>Saiba para onde vai o seu dinheiro.</h2>
          <p>Registre gastos em segundos, defina limites por categoria e acompanhe suas metas em um só lugar.</p>
        </div>
      </section>

      <main className="auth-form">
        <form onSubmit={handleSubmit}>
          <span className="logo only-mobile">Moneto</span>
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
        </form>
      </main>
    </div>
  )
}
