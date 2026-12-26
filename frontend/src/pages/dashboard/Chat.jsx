import { useState, useRef, useEffect } from 'react'
import { Send } from 'lucide-react'
import { inPeriod } from '../../utils/finance'
import api, { getBudgets, getTransactions } from '../../services/api'

const suggestions = [
  'Resumo do mês',
  'Onde gastei mais?',
  'Estou no orçamento?',
  'Como economizar mais?',
  'Previsão do mês',
]

function getNow() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export default function Chat() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'bot',
      text: 'Olá! Sou o seu assistente financeiro.\n\nVocê pode me perguntar qualquer coisa sobre suas finanças.\n\nComo posso ajudar hoje?',
      time: getNow(),
    }
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [showSugs, setShowSugs] = useState(true)
  const [settings, setSettings] = useState(null)
  const [budgets, setBudgets] = useState([])
  const [transactions, setTransactions] = useState([])
  const bottomRef = useRef(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [settingsRes, txRes, budgetsRes] = await Promise.all([
          api.get('/settings'),
          getTransactions(),
          getBudgets(),
        ])

        setSettings(settingsRes.data)
        setBudgets(budgetsRes.data || [])
        setTransactions(inPeriod(txRes.data || [], 'month'))
      } catch (err) {
        console.error('Erro ao carregar dados da IA:', err)
      }
    }

    loadData()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  function formatMoney(value) {
    return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`
  }

  function getExpenses() {
    return transactions.filter(t => t.tipo === 'DESPESA')
  }

  function getIncomes() {
    return transactions.filter(t => t.tipo === 'RECEITA')
  }

  function getTotal(list) {
    return list.reduce((total, t) => total + Number(t.valor || 0), 0)
  }

  function getBotReply(msg) {
    const m = msg.toLowerCase()
    const despesas = getExpenses()
    const receitas = getIncomes()
    const totalDespesas = getTotal(despesas)
    const totalReceitas = getTotal(receitas)
    const saldo = totalReceitas - totalDespesas

    if (m.includes('resumo')) {
      const maiorGasto = despesas.reduce((maior, atual) => {
        return Number(atual.valor || 0) > Number(maior?.valor || 0) ? atual : maior
      }, null)

      return `Resumo atual\n\nTotal gasto: ${formatMoney(totalDespesas)}\nTotal recebido: ${formatMoney(totalReceitas)}\nSaldo líquido: ${formatMoney(saldo)}\n\nMaior gasto: ${maiorGasto ? `${maiorGasto.categoria} (${formatMoney(maiorGasto.valor)})` : 'Nenhum gasto registrado ainda.'}`
    }

    if (m.includes('onde gastei') || m.includes('gastei mais')) {
      const resumo = {}

      despesas.forEach(t => {
        resumo[t.categoria] = (resumo[t.categoria] || 0) + Number(t.valor || 0)
      })

      const ranking = Object.entries(resumo)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)

      if (ranking.length === 0) {
        return 'Ainda não encontrei gastos registrados.'
      }

      return `Onde você mais gastou:\n\n${ranking.map((item, i) => `${i + 1}. ${item[0]} — ${formatMoney(item[1])}`).join('\n')}`
    }

    if (m.includes('orçamento') || m.includes('orcamento')) {
      const linhas = budgets
        .filter(({ limite }) => Number(limite) > 0)
        .map(({ categoria, limite }) => {
          const gasto = despesas
            .filter(t => t.categoria === categoria)
            .reduce((total, t) => total + Number(t.valor || 0), 0)

          const percentual = Number(limite) > 0
            ? Math.round((gasto / Number(limite)) * 100)
            : 0

          let status = 'OK'
          if (percentual >= 100) status = 'Estourou o limite'
          else if (percentual >= 90) status = 'Atenção'
          else if (percentual >= 75) status = 'Quase no limite'

          return `${categoria}: ${formatMoney(gasto)} / ${formatMoney(limite)} (${percentual}%) — ${status}`
        })

      if (linhas.length === 0) {
        return 'Ainda não encontrei orçamentos cadastrados. Vá em Configurações > Orçamento e defina os limites por categoria.'
      }

      return `Analisei seus orçamentos atuais:\n\n${linhas.join('\n')}`
    }

    if (m.includes('economizar')) {
      const resumo = {}

      despesas.forEach(t => {
        resumo[t.categoria] = (resumo[t.categoria] || 0) + Number(t.valor || 0)
      })

      const ranking = Object.entries(resumo).sort((a, b) => b[1] - a[1])

      if (ranking.length === 0) {
        return 'Ainda não tenho gastos suficientes para sugerir economia.'
      }

      const [categoria, valor] = ranking[0]
      const economia = valor * 0.2

      return `Com base nos seus gastos, sua maior categoria de despesa é ${categoria}, com ${formatMoney(valor)}.\n\nSe você reduzir 20% nessa categoria, pode economizar aproximadamente ${formatMoney(economia)}.`
    }

    if (m.includes('previsão') || m.includes('previsao')) {
      return `Com base nos dados atuais:\n\nReceitas registradas: ${formatMoney(totalReceitas)}\nDespesas registradas: ${formatMoney(totalDespesas)}\nSaldo projetado atual: ${formatMoney(saldo)}`
    }

    if (m.includes('gastei') || m.includes('paguei') || m.includes('comprei')) {
      return 'Ainda não estou lançando gastos automaticamente pelo chat. Por enquanto, registre pela tela de transações ou pelo fluxo do WhatsApp.'
    }

    return 'Você pode perguntar sobre resumo do mês, onde gastou mais, orçamento, economia ou previsão.'
  }

  function send(text) {
    const msg = text || input.trim()
    if (!msg) return

    setInput('')
    setShowSugs(false)
    setMessages(prev => [...prev, { id: Date.now(), role: 'user', text: msg, time: getNow() }])
    setTyping(true)

    setTimeout(() => {
      setTyping(false)
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'bot',
        text: getBotReply(msg),
        time: getNow()
      }])
    }, 400)
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div style={styles.wrap}>

      {/* Bot header */}
      <div style={styles.botHeader}>
        <div style={styles.botAvatar}>M</div>
        <div>
          <div style={{ fontFamily: 'var(--font-title)', fontSize: 15, fontWeight: 700 }}>
            Assistente Moneto
          </div>
          <div style={{ fontSize: 12, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block' }} />
            Responde com base nas suas transações do mês
          </div>
        </div>
        <div style={styles.waBadge}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: settings?.telefoneVerificado ? 'var(--accent)' : 'var(--accent2)', display: 'inline-block' }} />
          {settings?.telefoneVerificado ? 'WhatsApp verificado' : 'WhatsApp não verificado'}
        </div>
      </div>

      {/* Suggestions */}
      {showSugs && (
        <div style={styles.sugsWrap}>
          {suggestions.map(s => (
            <div
              key={s}
              style={styles.sug}
              onClick={() => send(s)}
            >
              {s}
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div style={styles.messages}>
        {messages.map(m => (
          <div
            key={m.id}
            style={{
              display: 'flex',
              gap: 10,
              alignItems: 'flex-end',
              maxWidth: '75%',
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              flexDirection: m.role === 'user' ? 'row-reverse' : 'row',
            }}
          >
            <div style={m.role === 'bot' ? styles.av : styles.avUser}>
              {m.role === 'bot' ? 'M' : 'Eu'}
            </div>
            <div>
              <div style={{
                fontSize: 11, color: 'var(--muted)', marginBottom: 4,
                textAlign: m.role === 'user' ? 'right' : 'left'
              }}>
                {m.role === 'bot' ? 'Assistente Moneto' : 'Você'} · {m.time}
              </div>
              <div style={{
                ...styles.bubble,
                ...(m.role === 'user' ? styles.bubbleUser : styles.bubbleBot)
              }}>
                {m.text.split('\n').map((line, i) => (
                  <span key={i}>{line}{i < m.text.split('\n').length - 1 && <br />}</span>
                ))}
              </div>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {typing && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', alignSelf: 'flex-start' }}>
            <div style={styles.av}>M</div>
            <div style={{ ...styles.bubble, ...styles.bubbleBot }}>
              <div style={{ display: 'flex', gap: 4, padding: '2px 0' }}>
                {[0, 1, 2].map(i => (
                  <span key={i} style={{
                    width: 7, height: 7, borderRadius: '50%',
                    background: 'var(--muted)', display: 'inline-block',
                    animation: 'bounce 1.2s ease infinite',
                    animationDelay: i * 0.2 + 's',
                  }} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={styles.inputWrap}>
        <textarea
          style={styles.input}
          placeholder="Pergunte: onde gastei mais?"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          rows={1}
        />
        <button style={styles.sendBtn} onClick={() => send()} aria-label="Enviar"><Send size={18} /></button>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
      `}</style>

    </div>
  )
}

const styles = {
  wrap: {
    display: 'flex', flexDirection: 'column',
    height: '100%',
  },
  botHeader: {
    display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16,
  },
  botAvatar: {
    width: 44, height: 44, borderRadius: 12,
    background: 'var(--bg4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
  },
  waBadge: {
    marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 7,
    background: 'color-mix(in srgb, var(--accent) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)',
    borderRadius: 20, padding: '6px 14px', fontSize: 12, fontWeight: 600, color: 'var(--accent)',
  },
  sugsWrap: { display: 'flex', flexWrap: 'wrap', gap: 8, paddingBottom: 14 },
  sug: {
    background: 'var(--bg3)', border: '1px solid var(--border)',
    borderRadius: 20, padding: '7px 14px', fontSize: 13,
    color: 'var(--muted)', cursor: 'pointer',
  },
  messages: {
    flex: 1, overflowY: 'auto',
    display: 'flex', flexDirection: 'column',
    gap: 14, paddingBottom: 12,
  },
  av: {
    width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
    background: 'var(--bg4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13, fontWeight: 700,
  },
  avUser: {
    width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
    background: 'color-mix(in srgb, var(--accent) 15%, transparent)', color: 'var(--accent)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13, fontWeight: 700,
  },
  bubble: {
    padding: '11px 15px', borderRadius: 16,
    fontSize: 14, lineHeight: 1.7, maxWidth: 420,
  },
  bubbleBot: {
    background: 'var(--card)', border: '1px solid var(--border)',
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    background: 'var(--bg4)', border: '1px solid var(--border-strong)',
    borderBottomRightRadius: 4, color: 'var(--white)',
  },
  inputWrap: {
    display: 'flex', gap: 10, alignItems: 'flex-end',
    paddingTop: 14, borderTop: '1px solid var(--border)',
  },
  input: {
    flex: 1, background: 'var(--bg3)', border: '1px solid var(--border)',
    borderRadius: 12, padding: '12px 16px', color: 'var(--white)',
    fontSize: 14, resize: 'none', outline: 'none',
    minHeight: 46, maxHeight: 120,
  },
  sendBtn: {
    width: 46, height: 46, borderRadius: 12,
    background: 'var(--action)', border: 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', fontSize: 18, color: 'var(--on-action)', flexShrink: 0,
  },
}
