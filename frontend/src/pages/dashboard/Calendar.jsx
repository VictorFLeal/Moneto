import { useEffect, useMemo, useState } from 'react'
import { getTransactions, getUpcomingIncomes } from '../../services/api'
import CategoryIcon from '../../components/ui/CategoryIcon'
import useIsMobile from '../../hooks/useIsMobile'
import { splitByToday } from '../../utils/finance'

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const monthNames = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

export default function Calendar() {
  const today = new Date()

  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(today.getMonth())
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [selectedDay, setSelectedDay] = useState(today.getDate())
  const isMobile = useIsMobile()

  useEffect(() => {
    async function load() {
      try {
        // Os ganhos fixos entram como previsão. Se essa parte falhar, o calendário ainda abre.
        const [res, incomes] = await Promise.all([
          getTransactions(),
          getUpcomingIncomes().catch(() => ({ data: [] })),
        ])
        const planned = incomes.data.map((income, i) => ({ ...income, id: `previsto-${i}`, tipo: 'RECEITA', previsto: true }))
        setTransactions([...(res.data || []), ...planned])
      } catch (err) {
        console.error('Erro ao carregar calendário:', err)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const monthTransactions = useMemo(() => {
    return transactions.filter(t => {
      if (!t.data) return false
      const date = new Date(`${t.data}T00:00:00`)
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear
    })
  }, [transactions, currentMonth, currentYear])

  const selectedDate = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`

  const selectedDayTransactions = useMemo(() => {
    return monthTransactions.filter(t => t.data === selectedDate)
  }, [monthTransactions, selectedDate])

  const transactionDays = useMemo(() => {
    return new Set(
      monthTransactions.map(t => {
        const date = new Date(`${t.data}T00:00:00`)
        return date.getDate()
      })
    )
  }, [monthTransactions])

  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1).getDay()
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate()
    const prevTotalDays = new Date(currentYear, currentMonth, 0).getDate()

    const prevDays = Array.from({ length: firstDay }, (_, i) => ({
      day: prevTotalDays - firstDay + i + 1,
      current: false,
    }))

    const currentDays = Array.from({ length: totalDays }, (_, i) => ({
      day: i + 1,
      current: true,
    }))

    return [...prevDays, ...currentDays]
  }, [currentMonth, currentYear])

  const upcoming = useMemo(() => splitByToday(transactions).upcoming.slice(0, 5), [transactions])

  function previousMonth() {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(y => y - 1)
    } else {
      setCurrentMonth(m => m - 1)
    }
    setSelectedDay(1)
  }

  function nextMonth() {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(y => y + 1)
    } else {
      setCurrentMonth(m => m + 1)
    }
    setSelectedDay(1)
  }


  function money(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
  }

  function formatDate(dateString) {
    const date = new Date(`${dateString}T00:00:00`)
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    })
  }

  const styles = {
    loading: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '40vh',
      flexDirection: 'column',
      gap: 12,
    },
    page: {
      width: '100%',
      maxWidth: '100%',
      overflowX: 'hidden',
    },
    g2: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
      gap: 16,
    },
    card: {
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      padding: isMobile ? 14 : 20,
      minWidth: 0,
      overflow: 'hidden',
    },
    calHeader: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
      gap: 10,
    },
    calNav: {
      width: 32,
      height: 32,
      borderRadius: 8,
      background: 'var(--bg3)',
      border: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      fontSize: 18,
      flexShrink: 0,
    },
    calTitle: {
      fontFamily: 'var(--font-title)',
      fontSize: isMobile ? 13 : 14,
      fontWeight: 700,
      textAlign: 'center',
    },
    daysHeader: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7,1fr)',
      textAlign: 'center',
      marginBottom: 6,
    },
    dayLabel: {
      fontSize: isMobile ? 10 : 11,
      fontWeight: 600,
      color: 'var(--muted)',
      padding: '4px 0',
    },
    daysGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7,1fr)',
      gap: isMobile ? 3 : 2,
      textAlign: 'center',
    },
    day: {
      padding: isMobile ? '7px 0' : '8px 2px',
      fontSize: isMobile ? 12 : 13,
      borderRadius: 8,
      cursor: 'pointer',
      color: 'var(--muted)',
      minHeight: isMobile ? 30 : 30,
      minWidth: 0,
    },
    dayMuted: {
      opacity: 0.25,
      cursor: 'default',
    },
    daySelected: {
      background: 'var(--action)',
      color: 'var(--on-action)',
      fontWeight: 700,
    },
    dayTodayBorder: {
      border: '1px solid var(--action)',
      color: 'var(--white)',
    },
    txDot: {
      position: 'absolute',
      bottom: 2,
      left: '50%',
      transform: 'translateX(-50%)',
      width: 4,
      height: 4,
      borderRadius: '50%',
      background: 'var(--accent)',
      display: 'block',
    },
    sectionTitle: {
      fontFamily: 'var(--font-title)',
      fontSize: 15,
      fontWeight: 700,
      marginBottom: 14,
    },
    dayHeader: {
      display: 'flex',
      alignItems: isMobile ? 'flex-start' : 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
      gap: 10,
      flexDirection: isMobile ? 'column' : 'row',
    },
    txItem: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '10px 0',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
      minWidth: 0,
    },
    txIcon: {
      width: 38,
      height: 38,
      borderRadius: 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 16,
      flexShrink: 0,
    },
    txInfo: {
      flex: 1,
      minWidth: 0,
    },
    txName: {
      fontSize: 13,
      fontWeight: 600,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    txCat: {
      fontSize: 11,
      color: 'var(--muted)',
      marginTop: 2,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    txValue: {
      fontFamily: 'var(--font-title)',
      fontSize: isMobile ? 13 : 14,
      fontWeight: 700,
      whiteSpace: 'nowrap',
      flexShrink: 0,
    },
    badge: {
      fontSize: 12,
      fontWeight: 600,
      color: 'var(--soft)',
      background: 'var(--tint)',
      border: '1px solid var(--border-strong)',
      padding: '3px 10px',
      borderRadius: 20,
      whiteSpace: 'nowrap',
    },
    empty: {
      textAlign: 'center',
      padding: '32px 0',
      color: 'var(--muted)',
      fontSize: 13,
    },
  }

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={{ fontSize: 30 }}>⏳</div>
        <div style={{ color: 'var(--muted)' }}>Carregando calendário...</div>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <div style={styles.g2}>
        <div>
          <div style={styles.card}>
            <div style={styles.calHeader}>
              <div style={styles.calNav} onClick={previousMonth}>‹</div>
              <div style={styles.calTitle}>
                {monthNames[currentMonth]} {currentYear}
              </div>
              <div style={styles.calNav} onClick={nextMonth}>›</div>
            </div>

            <div style={styles.daysHeader}>
              {weekDays.map(d => (
                <div key={d} style={styles.dayLabel}>{d}</div>
              ))}
            </div>

            <div style={styles.daysGrid}>
              {calendarDays.map((d, index) => {
                const isSelected = d.current && d.day === selectedDay
                const isToday =
                  d.current &&
                  d.day === today.getDate() &&
                  currentMonth === today.getMonth() &&
                  currentYear === today.getFullYear()

                return (
                  <div
                    key={`${d.current ? 'c' : 'p'}-${d.day}-${index}`}
                    style={{
                      ...styles.day,
                      ...(!d.current ? styles.dayMuted : {}),
                      ...(isSelected ? styles.daySelected : {}),
                      ...(isToday && !isSelected ? styles.dayTodayBorder : {}),
                      position: 'relative',
                    }}
                    onClick={() => d.current && setSelectedDay(d.day)}
                  >
                    {d.day}

                    {d.current && transactionDays.has(d.day) && (
                      <span style={styles.txDot} />
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div style={{ ...styles.card, marginTop: 16 }}>
            <div style={styles.sectionTitle}>Próximos lançamentos</div>

            {upcoming.length === 0 ? (
              <div style={styles.empty}>Nenhum lançamento futuro encontrado</div>
            ) : (
              upcoming.map(t => {
                const isExpense = t.tipo === 'DESPESA'

                return (
                  <div key={t.id} style={styles.txItem}>
                    <CategoryIcon name={t.categoria} />

                    <div style={styles.txInfo}>
                      <div style={styles.txName}>{t.descricao || 'Sem descrição'}</div>
                      <div style={styles.txCat}>
                        {t.categoria || 'Outros'} · {formatDate(t.data)}{t.previsto && ' · Previsto'}
                      </div>
                    </div>

                    <div
                      style={{
                        ...styles.txValue,
                        color: isExpense ? 'var(--white)' : 'var(--accent)',
                      }}
                    >
                      {isExpense ? '−' : '+'}{money(t.valor)}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.dayHeader}>
            <div style={styles.sectionTitle}>
              Dia {selectedDay} de {monthNames[currentMonth]}
            </div>

            <span style={styles.badge}>
              {selectedDayTransactions.length} {selectedDayTransactions.length === 1 ? 'transação' : 'transações'}
            </span>
          </div>

          {selectedDayTransactions.length === 0 ? (
            <div style={styles.empty}>Nenhuma transação neste dia</div>
          ) : (
            selectedDayTransactions.map(t => {
              const isExpense = t.tipo === 'DESPESA'

              return (
                <div key={t.id} style={styles.txItem}>
                  <CategoryIcon name={t.categoria} />

                  <div style={styles.txInfo}>
                    <div style={styles.txName}>{t.descricao || 'Sem descrição'}</div>
                    <div style={styles.txCat}>{t.categoria || 'Outros'}{t.previsto && ' · Previsto'}</div>
                  </div>

                  <div
                    style={{
                      ...styles.txValue,
                      color: isExpense ? 'var(--white)' : 'var(--accent)',
                    }}
                  >
                    {isExpense ? '−' : '+'}{money(t.valor)}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
