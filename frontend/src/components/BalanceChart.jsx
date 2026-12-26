import { useState } from 'react'
import { formatBalance, formatDate } from '../utils/format'

const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

// Escolhe marcas redondas (1, 2, 2,5 ou 5 vezes uma potência de 10) que cobrem todos os valores.
function buildTicks(min, max) {
  const rough = (max - min || 100) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map(n => n * power).find(n => n >= rough)
  const first = Math.floor(min / step)
  const last = Math.max(Math.ceil(max / step), first + 1)
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step)
}

// A linha é em degraus porque o saldo só muda quando existe um lançamento.
export default function BalanceChart({ opening, days, today }) {
  const [active, setActive] = useState(null)

  const total = days.length
  const hasFuture = days.slice(today).some(d => d.balance !== days[today - 1].balance)
  const visible = days.slice(0, hasFuture ? total : today)
  const values = [0, opening, ...visible.map(d => d.balance)]
  const ticks = buildTicks(Math.min(...values), Math.max(...values))
  const bottom = ticks[0]
  const top = ticks[ticks.length - 1]

  // O desenho usa uma caixa de 100 por 100, esticada pelo CSS. Os textos ficam fora do SVG para não deformar.
  const x = day => (day / total) * 100
  const y = value => ((top - value) / (top - bottom)) * 100
  const steps = list => list.map(d => `V${y(d.balance)}H${x(d.day)}`).join('')

  const past = `M0 ${y(opening)}${steps(days.slice(0, today))}`
  const future = `M${x(today)} ${y(days[today - 1].balance)}${steps(days.slice(today))}`
  const zero = y(0)

  const lowest = visible.reduce((min, d) => (d.balance < min.balance ? d : min))
  const last = days[today - 1]
  const shown = active === null ? null : visible[active]
  const marker = shown || last
  const labels = days.filter(d => d.day === 1 || (d.day % 5 === 0 && total - d.day > 2) || d.day === total)

  function handleMove(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - box.left) / box.width) * total)
    setActive(Math.min(Math.max(index, 0), visible.length - 1))
  }

  return (
    <figure className="chart">
      <figcaption className="chart-header">
        <h2>Saldo dia a dia</h2>
        <span className="chart-readout">
          {shown ? formatDate(shown.date) : `Menor saldo, ${formatDate(lowest.date)}`}:{' '}
          <span className={`num ${(shown || lowest).balance < 0 ? 'negative' : ''}`}>{formatBalance((shown || lowest).balance)}</span>
        </span>
      </figcaption>

      <div className="chart-body" aria-hidden="true">
        {ticks.map(t => (
          <span key={t} className="chart-tick" style={{ top: `${y(t)}%` }}>{compact.format(t).replace('-', '−')}</span>
        ))}
        <div className="chart-plot" onPointerMove={handleMove} onPointerDown={handleMove} onPointerLeave={() => setActive(null)}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              {/* Verde acima do zero e vermelho abaixo, com corte seco na linha do zero. */}
              <linearGradient id="balance-color" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
                <stop offset={`${zero}%`} stopColor="var(--accent)" />
                <stop offset={`${zero}%`} stopColor="var(--red)" />
              </linearGradient>
            </defs>
            {ticks.map(t => <path key={t} className={t === 0 ? 'chart-zero' : 'chart-grid'} d={`M0 ${y(t)}H100`} />)}
            <path className="chart-area" d={`${past}V${zero}H0Z`} fill="url(#balance-color)" />
            {hasFuture && <path className="chart-line future" d={future} stroke="url(#balance-color)" />}
            <path className="chart-line" d={past} stroke="url(#balance-color)" />
          </svg>
          {shown && <span className="chart-guide" style={{ left: `${x(shown.day - 0.5)}%` }} />}
          <span
            className={`chart-dot ${marker.balance < 0 ? 'below' : ''}`}
            style={{ left: `${x(shown ? shown.day - 0.5 : last.day)}%`, top: `${y(marker.balance)}%` }}
          />
        </div>
        <div className="chart-days">
          {labels.map(d => <span key={d.day} style={{ left: `${x(d.day - 0.5)}%` }}>{d.day}</span>)}
        </div>
      </div>

      {hasFuture && <p className="chart-note">Tracejado: lançamentos com data futura</p>}

      <div className="sr-only">
        <table>
          <caption>Saldo no fim de cada dia</caption>
          <tbody>
            {visible.map(d => <tr key={d.day}><th scope="row">{formatDate(d.date)}</th><td>{formatBalance(d.balance)}</td></tr>)}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
