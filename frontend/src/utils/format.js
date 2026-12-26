const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export const formatMoney = value => currency.format(Number(value) || 0)

// Saldo pode ser negativo: "− R$ 280,00", com o mesmo sinal usado nos lançamentos.
export const formatBalance = value => (value < 0 ? `−\u00a0${formatMoney(-value)}` : formatMoney(value))

// "2026-12-25" vira "25 dez". O horário fixo evita que o fuso mude o dia.
export function formatDate(iso) {
  if (!iso) return ''
  return new Date(`${iso}T12:00:00`)
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    .replace(' de ', ' ')
    .replace('.', '')
}

// null quer dizer que não há previsão de fim.
export const formatMonths = months =>
  months === null ? 'Sem previsão' : `${months} ${months === 1 ? 'mês' : 'meses'}`

export const formatPercent = (value, total) =>
  total > 0 ? Math.round((value / total) * 100) : 0

// "Dezembro de 2026"
export function formatMonth(date = new Date()) {
  const text = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Data de hoje no fuso do usuário. toISOString() usaria UTC e viraria o dia antes da hora no Brasil.
export function todayISO(date = new Date()) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const errorMessage = (err, fallback) => err?.response?.data?.error || fallback
