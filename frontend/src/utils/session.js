// Único lugar que lê e grava os dados de login no navegador.
const DEMO = 'moneto_demo'
const KEYS = { token: 'moneto_token', refresh: 'moneto_refresh', user: 'moneto_user' }

// A demonstração usa sessionStorage: vale só nesta aba e não mexe no login de verdade.
export const isDemo = () => sessionStorage.getItem(DEMO) !== null
const storage = () => (isDemo() ? sessionStorage : localStorage)

export function startDemo() {
  sessionStorage.clear()
  sessionStorage.setItem(DEMO, 'true')
  saveSession({ token: 'demo', refreshToken: 'demo', nome: 'Visitante', email: 'visitante@exemplo.com', perfil: 'individual', plano: 'business' })
}

export function saveSession(data) {
  storage().setItem(KEYS.token, data.token)
  storage().setItem(KEYS.refresh, data.refreshToken)
  updateUser({ nome: data.nome, email: data.email, perfil: data.perfil, plano: data.plano })
}

export function getUser() {
  try {
    return JSON.parse(storage().getItem(KEYS.user)) || {}
  } catch {
    return {}
  }
}

export function updateUser(changes) {
  storage().setItem(KEYS.user, JSON.stringify({ ...getUser(), ...changes }))
}

export const getToken = () => storage().getItem(KEYS.token)
export const getRefreshToken = () => storage().getItem(KEYS.refresh)

export function clearSession() {
  if (isDemo()) {
    sessionStorage.clear()
    return
  }
  Object.values(KEYS).forEach(key => storage().removeItem(key))
}
