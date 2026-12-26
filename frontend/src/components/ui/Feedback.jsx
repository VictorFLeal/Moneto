import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { setFeedbackListener } from './notify'
import Modal from './Modal'

export default function Feedback() {
  const [toasts, setToasts] = useState([])
  const [confirm, setConfirm] = useState(null)
  const timers = useRef({})

  const dismiss = id => setToasts(list => list.filter(t => t.id !== id))

  useEffect(() => setFeedbackListener(event => {
    if (event.kind === 'confirm') {
      setConfirm(event)
      return
    }
    // O texto identifica o aviso: se ele já está na tela, só o tempo recomeça.
    const id = `${event.level}:${event.message}`
    clearTimeout(timers.current[id])
    timers.current[id] = setTimeout(() => dismiss(id), event.link ? 8000 : 4000)
    setToasts(list => (list.some(t => t.id === id) ? list : [...list, { ...event, id }]))
  }), [])

  function answer(value) {
    confirm.resolve(value)
    setConfirm(null)
  }

  return (
    <>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.level}`}>
            <span>{t.message}</span>
            {t.link && (
              <Link to={t.link.to} className="btn btn-primary" onClick={() => { dismiss(t.id); t.link.onClick?.() }}>{t.link.label}</Link>
            )}
          </div>
        ))}
      </div>

      {confirm && (
        <Modal title="Confirmar" onClose={() => answer(false)} width={400}>
          <p className="text-muted">{confirm.message}</p>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => answer(false)}>Cancelar</button>
            <button type="button" className="btn btn-danger" onClick={() => answer(true)}>{confirm.action}</button>
          </div>
        </Modal>
      )}
    </>
  )
}
