const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export const formatMoney = value => currency.format(Number(value) || 0)

// "2026-12-25" vira "25 dez". O horário fixo evita que o fuso mude o dia.
export function formatDate(iso) {
  if (!iso) return ''
  return new Date(`${iso}T12:00:00`)
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    .replace(' de ', ' ')
    .replace('.', '')
}

export const formatPercent = (value, total) =>
  total > 0 ? Math.round((value / total) * 100) : 0

// Data de hoje no fuso do usuário. toISOString() usaria UTC e viraria o dia antes da hora no Brasil.
export function todayISO(date = new Date()) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const errorMessage = (err, fallback) => err?.response?.data?.error || fallback
