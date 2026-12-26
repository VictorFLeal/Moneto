import { useEffect, useState } from 'react'
import { getDebts, createDebt, updateDebt, deleteDebt } from '../../services/api'
import useIsMobile from '../../hooks/useIsMobile'
import { confirmDialog, toast } from '../../components/ui/notify'
import { interestSaved, orderDebts, simulateMinimum, simulatePlan } from '../../utils/debts'
import { errorMessage, formatMoney, formatMonths } from '../../utils/format'

const strategies = [
  {
    id: 'avalanche',
    title: 'Método Avalanche',
    sub: 'Paga primeiro a maior taxa de juros',
    tag: 'Menos juros',
    tagColor: 'var(--accent)',
    desc: 'Elimina primeiro os juros mais caros e reduz o total pago ao longo do tempo. Boa opção para quem quer economizar.'
  },
  {
    id: 'snowball',
    title: 'Método Bola de Neve',
    sub: 'Paga primeiro a menor dívida',
    tag: 'Resultados rápidos',
    tagColor: 'var(--accent2)',
    desc: 'Cada dívida quitada dá ânimo para continuar. Boa opção para quem precisa ver resultado logo para manter o foco.'
  },
  {
    id: 'hibrido',
    title: 'Método Híbrido',
    sub: 'Combina Avalanche e Bola de Neve',
    tag: 'Equilíbrio',
    tagColor: 'var(--soft)',
    desc: 'Quita primeiro a menor dívida, para ganhar ânimo, e depois segue pelas de maior juro.'
  },
]

const tips = [
  {
    title: 'Negocie as taxas',
    body: 'Muitos bancos aceitam renegociar. Ligue para o banco e peça redução dos juros antes de aceitar um parcelamento ruim.'
  },
  {
    title: 'Portabilidade de crédito',
    body: 'Se uma dívida tem juros muito altos, vale comparar com um empréstimo pessoal ou a portabilidade para reduzir o custo.'
  },
  {
    title: 'Registre todo pagamento',
    body: 'Sempre que pagar uma parcela, atualize o valor pago para o Moneto recalcular seu progresso.'
  },
  {
    title: 'Priorize uma dívida por vez',
    body: 'Dividir o valor extra entre várias dívidas pode dar sensação de esforço sem avanço. Escolha uma principal e acelere nela.'
  },
]

const formatRate = rate => `${rate.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% a.m.`

// Só aparece quando a simulação não chega ao fim.
function PayoffWarning({ plan }) {
  let detail = 'Aumente o valor extra ou tente renegociar os juros.'
  if (plan.monthly === 0) detail = 'Informe um valor extra por mês ou o pagamento mínimo de cada dívida.'
  else if (plan.firstInterest >= plan.monthly) {
    detail = `O pagamento de ${formatMoney(plan.monthly)} por mês não cobre os juros, que hoje são de ${formatMoney(plan.firstInterest)}.`
  }
  return <p role="status" style={{ fontSize: 13, color: 'var(--accent2)', lineHeight: 1.6 }}>Nesse ritmo, a dívida não será quitada. {detail}</p>
}

// Economia zero não aparece. Sem comparação possível, explica o motivo.
function Savings({ plan, reference }) {
  const saved = interestSaved(plan, reference)
  if (plan.months === null) return null
  if (saved === null) return <div>Pagando só o mínimo, a dívida não seria quitada</div>
  if (saved === 0) return null
  return <div>Economia em juros: <strong style={{ color: 'var(--accent)' }}>{formatMoney(saved)}</strong></div>
}

function toNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function inferCategory(nome) {
  const n = String(nome || '').toLowerCase()

  if (n.includes('cartão') || n.includes('cartao') || n.includes('nubank') || n.includes('inter')) {
    return 'Cartão'
  }

  if (n.includes('empréstimo') || n.includes('emprestimo') || n.includes('financiamento')) {
    return 'Empréstimo'
  }

  if (n.includes('curso') || n.includes('faculdade')) {
    return 'Educação'
  }

  return 'Outros'
}

function mapDebtFromApi(d) {
  return {
    id: d.id,
    name: d.nome || 'Dívida sem nome',
    total: toNumber(d.valorTotal),
    paid: toNumber(d.valorPago),
    rate: toNumber(d.taxaJuros),
    minPayment: toNumber(d.pagamentoMinimo),
    due: d.vencimento || '',
    status: d.status || 'ativa',
    category: inferCategory(d.nome),
    color: 'var(--soft)',
  }
}

export default function Debts() {
  const [debts, setDebts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [strategy, setStrategy] = useState('avalanche')
  const [extraBudget, setExtraBudget] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [activeTab, setActiveTab] = useState('plano')
  const [debtMode, setDebtMode] = useState(false)
  const isMobile = useIsMobile()

  const [paymentModal, setPaymentModal] = useState(null)
  const [paymentValue, setPaymentValue] = useState('')

  const [newDebt, setNewDebt] = useState({
    name: '',
    total: '',
    rate: '',
    minPayment: '',
    due: '',
    category: '',
  })

  async function loadDebts() {
    try {
      setLoading(true)
      setLoadError('')

      const res = await getDebts()
      const mapped = (res.data || []).map(mapDebtFromApi)

      setDebts(mapped)
    } catch (err) {
      console.error(err)
      setLoadError(errorMessage(err, 'Não foi possível carregar suas dívidas.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDebts()
  }, [])

  async function addDebt() {
    if (!newDebt.name || !newDebt.total) {
      toast.error('Preencha pelo menos o nome e o valor total da dívida.')
      return
    }

    try {
      setSaving(true)

      await createDebt({
        nome: newDebt.name,
        valorTotal: toNumber(newDebt.total),
        valorPago: 0,
        taxaJuros: toNumber(newDebt.rate),
        pagamentoMinimo: toNumber(newDebt.minPayment),
        vencimento: newDebt.due.trim(),
        status: 'ativa',
      })

      setNewDebt({
        name: '',
        total: '',
        rate: '',
        minPayment: '',
        due: '',
        category: '',
      })

      setShowAdd(false)
      toast.success('Dívida cadastrada com sucesso.')
      await loadDebts()
    } catch (err) {
      console.error(err)
      toast.error(errorMessage(err, 'Erro ao cadastrar dívida.'))
    } finally {
      setSaving(false)
    }
  }

  async function registerPayment(debt, value) {
    const payment = toNumber(value)

    if (!payment || payment <= 0) {
      toast.error('Digite um valor válido para pagamento.')
      return
    }

    try {
      setSaving(true)

      const newPaid = Math.min(debt.total, debt.paid + payment)

      await updateDebt(debt.id, {
        nome: debt.name,
        valorTotal: debt.total,
        valorPago: newPaid,
        taxaJuros: debt.rate,
        pagamentoMinimo: debt.minPayment,
        vencimento: debt.due,
        status: newPaid >= debt.total ? 'quitada' : 'ativa',
      })

      setPaymentModal(null)
      setPaymentValue('')
      toast.success('Pagamento registrado.')
      await loadDebts()
    } catch (err) {
      console.error(err)
      toast.error(errorMessage(err, 'Erro ao registrar pagamento.'))
    } finally {
      setSaving(false)
    }
  }

  async function payMinimum(debt) {
    await registerPayment(debt, debt.minPayment || 0)
  }

  async function payOffDebt(debt) {
    const remaining = debt.total - debt.paid
    await registerPayment(debt, remaining)
  }

  async function reactivateDebt(debt) {
    try {
      setSaving(true)

      await updateDebt(debt.id, {
        nome: debt.name,
        valorTotal: debt.total,
        valorPago: debt.paid,
        taxaJuros: debt.rate,
        pagamentoMinimo: debt.minPayment,
        vencimento: debt.due,
        status: 'ativa',
      })

      toast.success('Dívida reativada.')
      await loadDebts()
    } catch (err) {
      console.error(err)
      toast.error(errorMessage(err, 'Erro ao reativar dívida.'))
    } finally {
      setSaving(false)
    }
  }

  async function removeDebt(debt) {
    const ok = await confirmDialog(`Excluir a dívida "${debt.name}"?`)
    if (!ok) return

    try {
      setSaving(true)
      await deleteDebt(debt.id)
      toast.success('Dívida removida.')
      await loadDebts()
    } catch (err) {
      console.error(err)
      toast.error(errorMessage(err, 'Erro ao remover dívida.'))
    } finally {
      setSaving(false)
    }
  }

  const activeDebts = debts.filter(d => d.status !== 'quitada')
  const paidDebts = debts.filter(d => d.status === 'quitada')

  const totalDebt = activeDebts.reduce((sum, d) => sum + d.total, 0)
  const totalPaid = activeDebts.reduce((sum, d) => sum + d.paid, 0)
  const totalLeft = totalDebt - totalPaid
  const totalPct = totalDebt ? Math.round((totalPaid / totalDebt) * 100) : 0
  const totalMin = activeDebts.reduce((sum, d) => sum + d.minPayment, 0)

  const paidTotalDebt = paidDebts.reduce((sum, d) => sum + d.total, 0)
  const extra = Math.max(0, toNumber(extraBudget))

  const reference = simulateMinimum(activeDebts)
  const plans = Object.fromEntries(strategies.map(s => [s.id, simulatePlan(activeDebts, s.id, extra)]))
  const plan = plans[strategy]
  const sorted = orderDebts(activeDebts, strategy)
  const pace = extra > 0 ? `com ${formatMoney(extra)} a mais por mês` : 'sem valor extra'

  function payoffText(debt) {
    const months = plan.paidOffAt[debt.id]
    return months ? `Quitação prevista em ${formatMonths(months)}` : 'Sem previsão de quitação nesse ritmo'
  }

  const tabs = [
    { id: 'plano', label: 'Plano de quitação' },
    { id: 'simular', label: 'Simulador' },
    { id: 'dicas', label: 'Dicas' },
    { id: 'historico', label: 'Progresso' },
  ]

  const styles = {
    page: {
      width: '100%',
      overflowX: 'hidden',
    },
    loadingBox: {
      height: '60vh',
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    spinner: {
      width: 34,
      height: 34,
      border: '3px solid rgba(255,255,255,0.08)',
      borderTopColor: 'var(--action)',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    },
    debtModeCard: {
      background: debtMode ? 'color-mix(in srgb, var(--accent) 8%, transparent)' : 'rgba(255,255,255,0.08)',
      border: debtMode ? '1px solid color-mix(in srgb, var(--accent) 25%, transparent)' : '1px solid rgba(255,255,255,0.25)',
      borderRadius: 16,
      padding: isMobile ? 16 : 18,
      marginBottom: 20,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: isMobile ? 'stretch' : 'center',
      flexDirection: isMobile ? 'column' : 'row',
      gap: 14,
    },
    debtModeBtn: {
      background: 'var(--action)',
      color: 'var(--on-action)',
      border: 'none',
      borderRadius: 9,
      padding: '9px 16px',
      fontSize: 12,
      fontWeight: 800,
      cursor: 'pointer',
      width: isMobile ? '100%' : 'auto',
    },
    kpiGrid: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : 'repeat(4,1fr)',
      gap: 16,
      marginBottom: 20,
    },
    card: {
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      padding: isMobile ? 16 : 20,
      minWidth: 0,
      overflow: 'hidden',
    },
    kpiCard: {
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      padding: '18px 20px',
      minWidth: 0,
      overflow: 'hidden',
    },
    kpiLabel: {
      fontSize: 11,
      fontWeight: 600,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      color: 'var(--muted)',
      marginBottom: 6,
    },
    kpiValue: {
      fontFamily: 'var(--font-title)',
      fontSize: isMobile ? 20 : 22,
      fontWeight: 800,
      letterSpacing: -1,
      wordBreak: 'break-word',
    },
    progressFooter: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: 10,
      marginTop: 8,
      fontSize: 12,
      color: 'var(--muted)',
      flexDirection: isMobile ? 'column' : 'row',
    },
    tabs: {
      display: 'flex',
      gap: 3,
      background: 'var(--bg3)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: 4,
      marginBottom: 20,
      width: isMobile ? '100%' : 'fit-content',
      flexWrap: 'wrap',
    },
    tab: {
      padding: isMobile ? '8px 10px' : '8px 16px',
      borderRadius: 7,
      fontSize: 13,
      cursor: 'pointer',
      transition: 'all 0.18s',
      flex: isMobile ? '1 0 45%' : 'unset',
      textAlign: 'center',
    },
    empty: {
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      padding: isMobile ? 24 : 36,
      textAlign: 'center',
      marginBottom: 20,
    },
    addGrid: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
      gap: 10,
      marginBottom: 10,
    },
    buttonRow: {
      display: 'flex',
      gap: 8,
      flexDirection: isMobile ? 'column' : 'row',
    },
    planGrid: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
      gap: 16,
    },
    sectionTitle: {
      fontFamily: 'var(--font-title)',
      fontSize: 15,
      fontWeight: 700,
      marginBottom: 14,
    },
    stratCard: {
      borderRadius: 12,
      padding: 14,
      marginBottom: 10,
      cursor: 'pointer',
      transition: 'all 0.18s',
    },
    stratIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      background: 'var(--tint)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 18,
      flexShrink: 0,
    },
    strategyDesc: {
      fontSize: 12,
      color: 'var(--muted)',
      lineHeight: 1.5,
      marginTop: 6,
      padding: 8,
      background: 'var(--tint)',
      borderRadius: 8,
    },
    radio: {
      width: 20,
      height: 20,
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 10,
      color: 'var(--on-action)',
      flexShrink: 0,
    },
    projection: {
      padding: 14,
      background: 'color-mix(in srgb, var(--accent) 6%, transparent)',
      border: '1px solid color-mix(in srgb, var(--accent) 15%, transparent)',
      borderRadius: 10,
    },
    input: {
      width: '100%',
      background: 'var(--bg3)',
      border: '1px solid var(--border)',
      borderRadius: 9,
      padding: '10px 13px',
      color: 'var(--white)',
      fontSize: 13,
      outline: 'none',
      boxSizing: 'border-box',
    },
    primaryBtn: {
      flex: 1,
      background: 'var(--action)',
      color: 'var(--on-action)',
      border: 'none',
      borderRadius: 9,
      padding: 10,
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
    },
    secondaryBtn: {
      flex: 1,
      background: 'transparent',
      border: '1px solid var(--border)',
      borderRadius: 9,
      padding: 10,
      color: 'var(--white)',
      fontSize: 13,
      cursor: 'pointer',
    },
    smallPrimaryBtn: {
      background: 'var(--action)',
      color: 'var(--on-action)',
      border: 'none',
      borderRadius: 9,
      padding: '7px 14px',
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer',
      width: isMobile ? '100%' : 'auto',
    },
    miniBtn: {
      background: 'rgba(255,255,255,0.12)',
      border: '1px solid rgba(255,255,255,0.25)',
      color: 'var(--soft)',
      borderRadius: 8,
      padding: '7px 10px',
      fontSize: 11,
      fontWeight: 700,
      cursor: 'pointer',
    },
    dangerMiniBtn: {
      background: 'color-mix(in srgb, var(--red) 10%, transparent)',
      border: '1px solid color-mix(in srgb, var(--red) 25%, transparent)',
      color: 'var(--red)',
      borderRadius: 8,
      padding: '7px 10px',
      fontSize: 11,
      fontWeight: 700,
      cursor: 'pointer',
    },
    rank: {
      width: 28,
      height: 28,
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'var(--font-title)',
      fontSize: 12,
      fontWeight: 800,
      flexShrink: 0,
    },
    debtHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      marginBottom: 10,
      minWidth: 0,
    },
    debtInfo: {
      flex: 1,
      minWidth: 0,
    },
    debtRight: {
      textAlign: isMobile ? 'left' : 'right',
      flexShrink: 0,
      width: isMobile ? '100%' : 'auto',
    },
    debtButtons: {
      display: 'flex',
      gap: 8,
      marginTop: 12,
      flexWrap: 'wrap',
    },
    row: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: isMobile ? 'flex-start' : 'center',
      gap: 12,
      padding: '12px 0',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
      flexDirection: isMobile ? 'column' : 'row',
    },
    rowColumn: {
      padding: '12px 0',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
    },
    progressRowHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: 8,
      gap: 10,
      flexDirection: isMobile ? 'column' : 'row',
    },
    progressValues: {
      display: 'flex',
      gap: isMobile ? 6 : 16,
      fontSize: 12,
      flexDirection: isMobile ? 'column' : 'row',
    },
    tipsGrid: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
      gap: 14,
      marginBottom: 20,
    },
    tipCard: {
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      padding: isMobile ? 16 : 20,
      display: 'flex',
      gap: 14,
      minWidth: 0,
    },
    tipIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      background: 'var(--tint)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 20,
      flexShrink: 0,
    },
    aiCard: {
      background: 'var(--card)',
      border: '1px solid var(--border-strong)',
      borderRadius: 16,
      padding: isMobile ? 16 : 20,
    },
    paidCard: {
      background: 'color-mix(in srgb, var(--accent) 6%, transparent)',
      border: '1px solid color-mix(in srgb, var(--accent) 14%, transparent)',
      borderRadius: 12,
      padding: 14,
      marginBottom: 10,
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : '1fr auto auto auto',
      gap: 10,
      alignItems: 'center',
      minWidth: 0,
    },
    modalOverlay: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: isMobile ? 16 : 0,
    },
    modal: {
      width: isMobile ? '100%' : 380,
      maxWidth: 380,
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      padding: 22,
      boxShadow: '0 20px 80px rgba(0,0,0,0.35)',
    },
  }

  if (loading) {
    return (
      <div style={styles.loadingBox}>
        <div style={styles.spinner} />
        <div style={{ color: 'var(--muted)', fontSize: 14 }}>Carregando dívidas...</div>
        <style>{spinStyle}</style>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="empty">
        <strong>{loadError}</strong>
        <button type="button" className="btn btn-primary" onClick={loadDebts}>Tentar de novo</button>
      </div>
    )
  }

  return (
    <div className="wide" style={styles.page}>
      <div style={styles.debtModeCard}>
        <div>
          <div style={{ fontFamily: 'var(--font-title)', fontSize: 16, fontWeight: 800, marginBottom: 4 }}>
            {debtMode ? 'Modo sair da dívida ativo' : 'Modo sair da dívida'}
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
            {debtMode
              ? 'A dívida que recebe o valor extra primeiro fica em destaque. A projeção não muda.'
              : 'Ative para destacar a dívida que recebe o valor extra primeiro.'}
          </div>
        </div>

        <button style={styles.debtModeBtn} onClick={() => setDebtMode(v => !v)}>
          {debtMode ? 'Desativar modo' : 'Ativar modo'}
        </button>
      </div>

      <div style={styles.kpiGrid}>
        {[
          {
            label: 'Total em dívidas',
            value: `${formatMoney(totalLeft)}`,
            color: 'var(--white)',
            sub: `de ${formatMoney(totalDebt)} ativas`,
          },
          {
            label: 'Já quitado',
            value: `${formatMoney(paidTotalDebt)}`,
            color: 'var(--accent)',
            sub: paidDebts.length === 1 ? '1 dívida quitada' : `${paidDebts.length} dívidas quitadas`,
          },
          {
            label: 'Previsão de quitação',
            value: activeDebts.length ? formatMonths(plan.months) : '—',
            color: 'var(--accent2)',
            sub: activeDebts.length ? pace : 'nenhuma dívida ativa',
          },
          {
            label: 'Mínimo mensal',
            value: `${formatMoney(totalMin)}`,
            color: 'var(--soft)',
            sub: 'pagamento mínimo total',
          },
        ].map(s => (
          <div key={s.label} style={styles.kpiCard}>
            <div style={styles.kpiLabel}>{s.label}</div>
            <div style={{ ...styles.kpiValue, color: s.color }}>
              {s.value}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ ...styles.card, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, gap: 10 }}>
          <span style={{ fontFamily: 'var(--font-title)', fontSize: 15, fontWeight: 700 }}>
            Progresso geral de quitação
          </span>
          <span style={{ fontSize: 14, color: 'var(--accent)', fontWeight: 700 }}>{totalPct}%</span>
        </div>

        <div style={{ height: 10, background: 'rgba(255,255,255,0.1)', borderRadius: 5, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${totalPct}%`,
            background: 'var(--accent)',
            borderRadius: 5,
            transition: 'width 0.6s ease',
          }} />
        </div>

        <div style={styles.progressFooter}>
          <span>{formatMoney(totalPaid)} pago em dívidas ativas</span>
          <span>{formatMoney(totalDebt)} total ativo</span>
        </div>
      </div>

      <div style={styles.tabs}>
        {tabs.map(t => (
          <div
            key={t.id}
            style={{
              ...styles.tab,
              color: activeTab === t.id ? 'var(--on-action)' : 'var(--muted)',
              background: activeTab === t.id ? 'var(--action)' : 'transparent',
              fontWeight: activeTab === t.id ? 600 : 400,
            }}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </div>
        ))}
      </div>

      {activeDebts.length === 0 && (
        <div style={styles.empty}>
          <h3 style={{ fontFamily: 'var(--font-title)', marginBottom: 8 }}>
            Nenhuma dívida ativa
          </h3>
          <p style={{ color: 'var(--muted)', fontSize: 14, maxWidth: 520, margin: '0 auto 20px', lineHeight: 1.6 }}>
            Cadastre uma nova dívida para o Moneto montar uma estratégia de quitação, simular cenários e acompanhar seu progresso.
          </p>
          <button style={styles.primaryBtn} onClick={() => setShowAdd(true)}>
            Adicionar dívida
          </button>
        </div>
      )}

      {showAdd && (
        <div style={{ ...styles.card, marginBottom: 20, background: 'var(--bg3)' }}>
          <div style={{ fontFamily: 'var(--font-title)', fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
            Nova dívida
          </div>

          <div style={styles.addGrid}>
            <input style={styles.input} placeholder="Nome da dívida" value={newDebt.name} onChange={e => setNewDebt(p => ({ ...p, name: e.target.value }))} />
            <input style={styles.input} placeholder="Categoria (Cartão, Empréstimo...)" value={newDebt.category} onChange={e => setNewDebt(p => ({ ...p, category: e.target.value }))} />
            <input style={styles.input} type="number" placeholder="Valor total (R$)" value={newDebt.total} onChange={e => setNewDebt(p => ({ ...p, total: e.target.value }))} />
            <input style={styles.input} type="number" placeholder="Taxa de juros (% a.m.)" value={newDebt.rate} onChange={e => setNewDebt(p => ({ ...p, rate: e.target.value }))} />
            <input style={styles.input} type="number" placeholder="Pagamento mínimo" value={newDebt.minPayment} onChange={e => setNewDebt(p => ({ ...p, minPayment: e.target.value }))} />
            <input style={styles.input} placeholder="Vencimento (ex: Dia 10)" value={newDebt.due} onChange={e => setNewDebt(p => ({ ...p, due: e.target.value }))} />
          </div>

          <div style={styles.buttonRow}>
            <button style={styles.secondaryBtn} onClick={() => setShowAdd(false)} disabled={saving}>Cancelar</button>
            <button style={styles.primaryBtn} onClick={addDebt} disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar dívida'}
            </button>
          </div>
        </div>
      )}

      {activeDebts.length > 0 && activeTab === 'plano' && (
        <div style={styles.planGrid}>
          <div>
            <div style={styles.card}>
              <div style={styles.sectionTitle}>Escolha a estratégia</div>

              {strategies.map(s => (
                <div
                  key={s.id}
                  style={{
                    ...styles.stratCard,
                    border: `1px solid ${strategy === s.id ? 'var(--action)' : 'var(--border)'}`,
                    background: strategy === s.id ? 'var(--tint)' : 'var(--bg3)',
                  }}
                  onClick={() => setStrategy(s.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 14 }}>{s.title}</strong>
                        <span style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: s.tagColor,
                          background: `color-mix(in srgb, ${s.tagColor} 13%, transparent)`,
                          border: `1px solid color-mix(in srgb, ${s.tagColor} 27%, transparent)`,
                          padding: '2px 8px',
                          borderRadius: 20,
                        }}>
                          {s.tag}
                        </span>
                      </div>

                      <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>{s.sub}</div>

                      {strategy === s.id && (
                        <div style={styles.strategyDesc}>{s.desc}</div>
                      )}

                      <div style={{ fontSize: 12, color: 'var(--soft)', marginTop: 6 }}>
                        {plans[s.id].months === null
                          ? 'Não quita nesse ritmo'
                          : `${formatMonths(plans[s.id].months)} · ${formatMoney(plans[s.id].interest)} de juros`}
                      </div>
                    </div>

                    <div style={{
                      ...styles.radio,
                      border: `2px solid ${strategy === s.id ? 'var(--action)' : 'var(--border)'}`,
                      background: strategy === s.id ? 'var(--action)' : 'transparent',
                    }}>
                      {strategy === s.id ? '✓' : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ ...styles.card, marginTop: 16 }}>
              <div style={styles.sectionTitle}>Orçamento extra mensal</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>
                Quanto você pode pagar além do mínimo por mês?
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <input style={{ ...styles.input, maxWidth: 120 }} type="number" min="0" placeholder="0" aria-label="Valor extra por mês" value={extraBudget} onChange={e => setExtraBudget(e.target.value)} />
                <span style={{ fontSize: 13, color: 'var(--muted)' }}>R$/mês</span>
              </div>

              <div style={styles.projection}>
                <div style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600, marginBottom: 6 }}>
                  Projeção {pace}
                </div>
                {plan.months === null && <PayoffWarning plan={plan} />}
                <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.7 }}>
                  {plan.months !== null && <div>Você quita tudo em <strong style={{ color: 'var(--white)' }}>{formatMonths(plan.months)}</strong></div>}
                  {plan.interest > 0 && <div>Juros até o fim: <strong style={{ color: 'var(--white)' }}>{formatMoney(plan.interest)}</strong></div>}
                  <Savings plan={plan} reference={reference} />
                  <div>Pagamento total por mês: <strong style={{ color: 'var(--white)' }}>{formatMoney(plan.monthly)}</strong></div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5, marginTop: 8 }}>
                  {interestSaved(plan, reference) > 0 && 'A economia compara com pagar só o mínimo de cada dívida. '}
                  A conta usa juros fixos, sem novas compras, multas ou tarifas.
                </div>
              </div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', marginBottom: 12, gap: 10, flexDirection: isMobile ? 'column' : 'row' }}>
              <div style={styles.sectionTitle}>Ordem de pagamento</div>
              <button style={styles.smallPrimaryBtn} onClick={() => setShowAdd(v => !v)}>
                Adicionar
              </button>
            </div>

            {sorted.map((d, i) => {
              const remaining = d.total - d.paid
              const pct = d.total ? Math.round((d.paid / d.total) * 100) : 0

              return (
                <div
                  key={d.id}
                  style={{
                    ...styles.card,
                    borderLeft: `3px solid ${debtMode && i === 0 ? 'var(--accent)' : d.color}`,
                    background: 'var(--card)',
                    marginBottom: 10,
                  }}
                >
                  <div style={{ ...styles.debtHeader, flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'center' }}>
                    <div style={{ ...styles.rank, background: 'var(--tint)', border: '1px solid var(--border-strong)' }}>{i + 1}</div>

                    <div style={styles.debtInfo}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{d.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {[d.category, d.due && `Vencimento: ${d.due}`, `Juros: ${formatRate(d.rate)}`].filter(Boolean).join(' · ')}
                      </div>
                    </div>

                    <div style={styles.debtRight}>
                      <div style={{ fontFamily: 'var(--font-title)', fontSize: 16, fontWeight: 800, color: d.color }}>
                        {formatMoney(remaining)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>Mín: {formatMoney(d.minPayment)}</div>
                    </div>
                  </div>

                  <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: debtMode && i === 0 ? 'var(--accent)' : d.color, borderRadius: 3 }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 11, color: 'var(--muted)', gap: 10 }}>
                    <span>{pct}% pago</span>
                    <span>{formatMoney(d.paid)} de {formatMoney(d.total)}</span>
                  </div>

                  <div style={{ marginTop: 5, fontSize: 11, color: 'var(--muted)' }}>{payoffText(d)}</div>

                  {i === 0 && (
                    <div style={{ marginTop: 8, fontSize: 11, color: 'var(--accent)', fontWeight: 700 }}>
                      Comece por esta: recebe o valor extra primeiro
                    </div>
                  )}

                  <div style={styles.debtButtons}>
                    <button style={styles.miniBtn} onClick={() => payMinimum(d)} disabled={saving}>Pagar mínimo</button>
                    <button style={styles.miniBtn} onClick={() => setPaymentModal(d)} disabled={saving}>Registrar pagamento</button>
                    <button style={styles.miniBtn} onClick={() => payOffDebt(d)} disabled={saving}>Quitar</button>
                    <button style={styles.dangerMiniBtn} onClick={() => removeDebt(d)} disabled={saving}>Excluir</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {paidDebts.length > 0 && (
        <div style={{ ...styles.card, marginTop: 20 }}>
          <div style={styles.sectionTitle}>Dívidas quitadas</div>

          {paidDebts.map(d => (
            <div key={d.id} style={{
              ...styles.paidCard,
              borderLeft: '3px solid var(--accent)',
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{d.name}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                  {['Quitada', d.category, d.due].filter(Boolean).join(' · ')}
                </div>
              </div>

              <div style={{ textAlign: isMobile ? 'left' : 'right' }}>
                <div style={{ fontFamily: 'var(--font-title)', fontSize: 15, fontWeight: 800, color: 'var(--accent)' }}>
                  {formatMoney(d.total)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--accent)' }}>
                  100% pago
                </div>
              </div>

              <button style={styles.miniBtn} onClick={() => reactivateDebt(d)} disabled={saving}>
                Reativar
              </button>

              <button style={styles.dangerMiniBtn} onClick={() => removeDebt(d)} disabled={saving}>
                Excluir
              </button>
            </div>
          ))}
        </div>
      )}

      {activeDebts.length > 0 && activeTab === 'simular' && (
        <div style={styles.planGrid}>
          <div style={styles.card}>
            <div style={styles.sectionTitle}>Simule diferentes cenários</div>

            {[300, 500, 700, 1000, 1500].map(budget => {
              const scenario = simulatePlan(activeDebts, strategy, budget)

              return (
                <div key={budget} style={styles.row}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>
                      {formatMoney(budget)} a mais por mês
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      Total mensal: {formatMoney(scenario.monthly)}
                    </div>
                  </div>

                  <div style={{ textAlign: isMobile ? 'left' : 'right' }}>
                    <div style={{ fontFamily: 'var(--font-title)', fontSize: 16, fontWeight: 700, color: scenario.months === null ? 'var(--accent2)' : 'var(--accent)' }}>
                      {scenario.months === null ? 'Não quita nesse ritmo' : formatMonths(scenario.months)}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}><Savings plan={scenario} reference={reference} /></div>
                  </div>
                </div>
              )
            })}
          </div>

          <div style={styles.card}>
            <div style={styles.sectionTitle}>Impacto das taxas de juros</div>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14, lineHeight: 1.6 }}>
              Exemplo com a taxa de cada dívida 30% menor, uma por vez, {pace}. A taxa nova depende da negociação com o banco.
            </p>

            {activeDebts.every(d => d.rate === 0) && <p className="text-muted">Nenhuma dívida ativa tem juros</p>}
            {activeDebts.filter(d => d.rate > 0).map(d => {
              const newRate = d.rate * 0.7
              const cheaper = simulatePlan(activeDebts.map(x => (x.id === d.id ? { ...x, rate: newRate } : x)), strategy, extra)
              const saved = interestSaved(cheaper, plan)

              return (
                <div key={d.id} style={styles.rowColumn}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{d.name}</div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 12, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--soft)' }}>Atual: {formatRate(d.rate)}</span>
                    <span style={{ color: 'var(--accent)' }}>Exemplo: {formatRate(newRate)}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--accent)', marginTop: 4 }}>
                    {cheaper.months === null && 'Ainda não quita nesse ritmo'}
                    {cheaper.months !== null && saved === null && `Passaria a quitar tudo em ${formatMonths(cheaper.months)}`}
                    {saved > 0 && `Economia em juros até o fim: ${formatMoney(saved)}`}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {activeDebts.length > 0 && activeTab === 'dicas' && (
        <div>
          <div style={styles.tipsGrid}>
            {tips.map(t => (
              <div key={t.title} style={styles.tipCard}>
                <div>
                  <div style={{ fontFamily: 'var(--font-title)', fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{t.title}</div>
                  <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>{t.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div style={styles.aiCard}>
            <div style={styles.sectionTitle}>Análise das suas dívidas</div>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7, margin: 0 }}>
              Pelo <strong style={{ color: 'var(--white)' }}>{strategies.find(s => s.id === strategy)?.title}</strong>,
              a prioridade agora é <strong style={{ color: 'var(--accent)' }}>{sorted[0]?.name}</strong>.
              {plan.months !== null && <> A previsão, {pace}, é quitar tudo em <strong style={{ color: 'var(--accent)' }}>{formatMonths(plan.months)}</strong>.</>}
            </p>
            {plan.months === null && <PayoffWarning plan={plan} />}
          </div>
        </div>
      )}

      {activeDebts.length > 0 && activeTab === 'historico' && (
        <div style={styles.card}>
          <div style={styles.sectionTitle}>Progresso atual</div>
          {plan.months === null
            ? <PayoffWarning plan={plan} />
            : <p className="text-muted">Previsão, {pace}: tudo quitado em {formatMonths(plan.months)}</p>}

          {activeDebts.map(d => {
            const pct = d.total ? Math.round((d.paid / d.total) * 100) : 0

            return (
              <div key={d.id} style={styles.rowColumn}>
                <div style={styles.progressRowHeader}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{d.name}</span>
                  <div style={styles.progressValues}>
                    <span style={{ color: 'var(--accent)' }}>Pago: {formatMoney(d.paid)}</span>
                    <span style={{ color: 'var(--muted)' }}>Restante: {formatMoney(d.total - d.paid)}</span>
                  </div>
                </div>

                <div style={{ height: 7, background: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent)', borderRadius: 4 }} />
                </div>

                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{pct}% quitado · {payoffText(d)}</div>
              </div>
            )
          })}
        </div>
      )}

      {paymentModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={{ fontFamily: 'var(--font-title)', fontSize: 18, fontWeight: 800, marginBottom: 8 }}>
              Registrar pagamento
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
              {paymentModal.name}: faltam {formatMoney(paymentModal.total - paymentModal.paid)}
            </div>

            <input
              style={styles.input}
              type="number"
              placeholder="Valor pago"
              value={paymentValue}
              onChange={e => setPaymentValue(e.target.value)}
            />

            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexDirection: isMobile ? 'column' : 'row' }}>
              <button style={styles.secondaryBtn} onClick={() => setPaymentModal(null)} disabled={saving}>Cancelar</button>
              <button style={styles.primaryBtn} onClick={() => registerPayment(paymentModal, paymentValue)} disabled={saving}>
                {saving ? 'Salvando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{spinStyle}</style>
    </div>
  )
}

const spinStyle = `
  @keyframes spin { to { transform: rotate(360deg) } }
`
