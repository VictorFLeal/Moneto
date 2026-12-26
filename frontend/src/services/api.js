import axios from 'axios'
import { clearSession, getRefreshToken, getToken, isDemo, saveSession } from '../utils/session'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'

const api = axios.create({ baseURL: API_URL, timeout: 20000 })

// Coloca o token em toda requisição, para as telas não precisarem se preocupar com isso.
api.interceptors.request.use(async config => {
  // Na demonstração nada vai para a rede. O import só baixa esse código quando ela é aberta.
  if (isDemo()) {
    config.adapter = (await import('./demo')).demoAdapter
    return config
  }
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshing = null

// Várias telas podem receber 401 juntas. Guardar a promessa faz todas usarem a mesma renovação.
function refreshSession() {
  refreshing ??= axios
    .post(`${API_URL}/auth/refresh`, null, { headers: { Authorization: `Bearer ${getRefreshToken()}` } })
    .then(res => saveSession(res.data))
    .finally(() => { refreshing = null })
  return refreshing
}

// O access token vence em 15 minutos. Ao receber 401, renova e repete o pedido uma única vez.
api.interceptors.response.use(
  response => response,
  async error => {
    const { config, response } = error
    const isAuthRoute = config?.url?.startsWith('/auth/')

    if (response?.status !== 401 || isAuthRoute || config.retried) throw error

    try {
      if (!getRefreshToken()) throw error
      await refreshSession()
    } catch (refreshError) {
      // Sem internet não é motivo para deslogar; só sai quando a API recusa o token.
      if (refreshError.response) {
        clearSession()
        window.location.assign('/login')
      }
      throw error
    }

    return api({ ...config, retried: true })
  }
)

// Auth
export const login = data => api.post('/auth/login', data)
export const register = data => api.post('/auth/register', data)
export const verifyPhone = data => api.post('/auth/verify-phone', data)
export const resendCode = telefone =>
  api.post('/auth/resend-code', { telefone })

// Planos
export const getPlans = () => api.get('/plans')

// Settings
export const getSettings = () => api.get('/settings')
export const updateSettings = data => api.put('/settings', data)

// Transações
export const getTransactions = () => api.get('/transactions')
export const createTransaction = data => api.post('/transactions', data)
export const updateTransaction = (id, data) => api.put(`/transactions/${id}`, data)
export const deleteTransaction = id => api.delete(`/transactions/${id}`)
export const getSummary = () => api.get('/transactions/summary')

// Metas
export const getGoals = () => api.get('/goals')
export const createGoal = data => api.post('/goals', data)
export const updateGoal = (id, data) => api.put(`/goals/${id}`, data)
export const deleteGoal = id => api.delete(`/goals/${id}`)
export const addGoalValue = (id, valor) =>
  api.post(`/goals/${id}/add-value`, { valor })

// Business
export const getBusinessEntries = () => api.get('/business/entries')
export const createBusinessEntry = data => api.post('/business/entries', data)
export const updateBusinessEntry = (id, data) => api.put(`/business/entries/${id}`, data)
export const deleteBusinessEntry = id => api.delete(`/business/entries/${id}`)
export const getBusinessSummary = () => api.get('/business/summary')

// Dívidas
export const getDebts = () => api.get('/debts')
export const createDebt = data => api.post('/debts', data)
export const updateDebt = (id, data) => api.put(`/debts/${id}`, data)
export const deleteDebt = id => api.delete(`/debts/${id}`)

// Dashboard
export const getDashboardSummary = () => api.get('/dashboard/summary')

// Reservas (cofrinho)
export const getReserves = () => api.get('/reserves')
export const createReserve = data => api.post('/reserves', data)
export const updateReserve = (id, data) => api.put(`/reserves/${id}`, data)
export const deleteReserve = id => api.delete(`/reserves/${id}`)
export const depositReserve = (id, valor) => api.post(`/reserves/${id}/deposit?valor=${valor}`)
export const withdrawReserve = (id, valor) => api.post(`/reserves/${id}/withdraw?valor=${valor}`)

// Ganhos fixos
export const getUpcomingIncomes = () => api.get('/recurring-incomes/upcoming')

// Orçamentos
export const getBudgets = () => api.get('/budgets')
export const createBudget = data => api.post('/budgets', data)
export const updateBudget = (id, data) => api.put(`/budgets/${id}`, data)
export const deleteBudget = id => api.delete(`/budgets/${id}`)

export default api
