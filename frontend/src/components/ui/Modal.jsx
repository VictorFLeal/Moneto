import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// <dialog> nativo: prende o foco, fecha com Esc e deixa o fundo inacessível sem código extra.
export default function Modal({ title, onClose, children, width = 480 }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="modal"
      style={{ maxWidth: width }}
      aria-label={title}
      onCancel={e => { e.preventDefault(); onClose() }}
      onMouseDown={e => { if (e.target === ref.current) onClose() }}
    >
      <div className="modal-body">
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
