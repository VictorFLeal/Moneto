import { useEffect, useState } from 'react'
import { setFeedbackListener } from './feedback'
import Modal from './Modal'

export default function Feedback() {
  const [toasts, setToasts] = useState([])
  const [confirm, setConfirm] = useState(null)

  useEffect(() => setFeedbackListener(event => {
    if (event.kind === 'confirm') {
      setConfirm(event)
      return
    }
    const id = crypto.randomUUID()
    setToasts(list => [...list, { ...event, id }])
    setTimeout(() => setToasts(list => list.filter(t => t.id !== id)), 4000)
  }), [])

  function answer(value) {
    confirm.resolve(value)
    setConfirm(null)
  }

  return (
    <>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => <div key={t.id} className={`toast ${t.level}`}>{t.message}</div>)}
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
