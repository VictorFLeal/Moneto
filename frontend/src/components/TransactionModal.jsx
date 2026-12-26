import { useEffect, useState } from 'react'
import api, { createTransaction, updateTransaction } from '../services/api'
import { errorMessage, formatDate, todayISO } from '../utils/format'
import { toast } from './ui/notify'
import Modal from './ui/Modal'

const empty = { tipo: 'DESPESA', valor: '', descricao: '', categoria: '', data: todayISO() }

// O mesmo formulário cria e edita: com "transaction", ele abre preenchido.
export default function TransactionModal({ transaction, onClose, onSuccess }) {
  const [form, setForm] = useState(() => (transaction ? { ...empty, ...transaction } : { ...empty, data: todayISO() }))
  const [categories, setCategories] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/categories')
      .then(res => setCategories(res.data || []))
      .catch(() => toast.error('Não foi possível carregar as categorias.'))
  }, [])

  const options = categories.filter(c => c.tipo === form.tipo).map(c => c.nome)
  if (form.categoria && transaction?.tipo === form.tipo && !options.includes(form.categoria)) options.push(form.categoria)
  const categoria = options.includes(form.categoria) ? form.categoria : options[0] || ''

  const set = field => event => setForm(f => ({ ...f, [field]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)

    const payload = {
      descricao: form.descricao.trim(),
      valor: Number(form.valor),
      tipo: form.tipo,
      categoria: categoria || 'Outros',
      data: form.data,
      origem: form.origem || 'manual',
    }

    try {
      if (transaction) await updateTransaction(transaction.id, payload)
      else await createTransaction(payload)
      const scheduled = payload.data > todayISO() ? ` para ${formatDate(payload.data)}. Veja em Transações > Futuras` : ''
      toast.success(`${transaction ? 'Transação atualizada' : 'Transação salva'}${scheduled}`)
      onClose()
      onSuccess?.()
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível salvar. Tente de novo.'))
      setSaving(false)
    }
  }

  return (
    <Modal title={transaction ? 'Editar transação' : 'Nova transação'} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="segmented full" role="group" aria-label="Tipo">
          {[['DESPESA', 'Despesa'], ['RECEITA', 'Receita']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={form.tipo === value} onClick={() => setForm(f => ({ ...f, tipo: value }))}>
              {label}
            </button>
          ))}
        </div>

        <label className="field">
          <span>Valor (R$)</span>
          <input className="input input-money" type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="0,00" value={form.valor} onChange={set('valor')} required autoFocus />
        </label>

        <label className="field">
          <span>Descrição</span>
          <input className="input" maxLength={120} placeholder="Mercado, Uber, salário..." value={form.descricao} onChange={set('descricao')} required />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Categoria</span>
            <select className="input" value={categoria} onChange={set('categoria')}>
              {options.map(nome => <option key={nome}>{nome}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Data</span>
            <input className="input" type="date" value={form.data} onChange={set('data')} required />
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  )
}
