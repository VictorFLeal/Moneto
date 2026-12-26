const levelOf = percent => (percent >= 100 ? 'danger' : percent >= 80 ? 'warning' : 'ok')

export default function Progress({ label, percent, neutral = false }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.min(percent, 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className={neutral ? 'neutral' : levelOf(percent)} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  )
}
