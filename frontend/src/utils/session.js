// Único lugar que lê e grava os dados de login no navegador.
const KEYS = { token: 'moneto_token', refresh: 'moneto_refresh', user: 'moneto_user' }

export function saveSession(data) {
  localStorage.setItem(KEYS.token, data.token)
  localStorage.setItem(KEYS.refresh, data.refreshToken)
  updateUser({ nome: data.nome, email: data.email, perfil: data.perfil, plano: data.plano })
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.user)) || {}
  } catch {
    return {}
  }
}

export function updateUser(changes) {
  localStorage.setItem(KEYS.user, JSON.stringify({ ...getUser(), ...changes }))
}

export const getToken = () => localStorage.getItem(KEYS.token)
export const getRefreshToken = () => localStorage.getItem(KEYS.refresh)

export function clearSession() {
  Object.values(KEYS).forEach(key => localStorage.removeItem(key))
}
