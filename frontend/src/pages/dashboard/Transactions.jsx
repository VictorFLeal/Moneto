import { useCallback, useEffect, useState } from 'react'
import { Pencil, Search, Trash2 } from 'lucide-react'
import { deleteTransaction, getTransactions } from '../../services/api'
import TransactionItem from '../../components/TransactionItem'
import TransactionModal from '../../components/TransactionModal'
import { confirmDialog, toast } from '../../components/ui/notify'
import { inPeriod, sum } from '../../utils/finance'
import { errorMessage, formatMoney } from '../../utils/format'

const periods = [['week', '7 dias'], ['month', 'Mês'], ['year', 'Ano'], ['future', 'Futuras']]

export default function Transactions({ onAddTx }) {
  const [transactions, setTransactions] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [period, setPeriod] = useState('month')
  const [editing, setEditing] = useState(null)

  const load = useCallback(() => getTransactions()
    .then(res => setTransactions(res.data || []))
    .catch(err => {
      setTransactions(current => current || [])
      toast.error(errorMessage(err, 'Não foi possível carregar as transações.'))
    }), [])

  useEffect(() => { load() }, [load])

  async function handleDelete(t) {
    if (!(await confirmDialog(`Excluir "${t.descricao}"?`))) return
    try {
      await deleteTransaction(t.id)
      toast.success('Transação excluída.')
      load()
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível excluir.'))
    }
  }

  if (!transactions) return <div className="loading">Carregando...</div>

  const term = search.trim().toLowerCase()
  const filtered = inPeriod(transactions, period).filter(t =>
    (!term || t.descricao?.toLowerCase().includes(term)) && (!category || t.categoria === category))
  const categories = [...new Set(transactions.map(t => t.categoria))].sort((a, b) => a.localeCompare(b))
  const receitas = sum(filtered, 'RECEITA')
  const despesas = sum(filtered, 'DESPESA')

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="search">
          <Search size={17} aria-hidden="true" />
          <input className="input" type="search" placeholder="Buscar transação" aria-label="Buscar transação" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input" aria-label="Categoria" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <div className="segmented" role="group" aria-label="Período">
          {periods.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>
          ))}
        </div>
      </div>

      <dl className="card totals">
        <div><dt>Entradas</dt><dd className="positive">{formatMoney(receitas)}</dd></div>
        <div><dt>Saídas</dt><dd>{formatMoney(despesas)}</dd></div>
        <div><dt>Resultado</dt><dd className={receitas < despesas ? 'negative' : 'positive'}>{formatMoney(receitas - despesas)}</dd></div>
      </dl>

      <section className="card">
        {filtered.length === 0 ? (
          <div className="empty">
            <strong>{transactions.length === 0 ? 'Nenhuma transação ainda' : 'Nada encontrado com esses filtros'}</strong>
            {transactions.length === 0 && <button type="button" className="btn btn-primary" onClick={onAddTx}>Adicionar transação</button>}
          </div>
        ) : (
          <ul className="tx-list">
            {filtered.map(t => (
              <TransactionItem key={t.id} transaction={t}>
                <div className="tx-actions">
                  <button type="button" className="icon-btn" onClick={() => setEditing(t)} aria-label={`Editar ${t.descricao}`}><Pencil size={16} /></button>
                  <button type="button" className="icon-btn" onClick={() => handleDelete(t)} aria-label={`Excluir ${t.descricao}`}><Trash2 size={16} /></button>
                </div>
              </TransactionItem>
            ))}
          </ul>
        )}
      </section>

      {editing && <TransactionModal transaction={editing} onClose={() => setEditing(null)} onSuccess={load} />}
    </div>
  )
}
