const escape = value => {
  const text = String(value ?? '')
  // Um texto que começa com = + - @ poderia virar fórmula ao abrir no Excel.
  const safe = typeof value === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

export function downloadTransactionsCsv(transactions, fileName) {
  const rows = transactions.map(t => [
    t.data, t.descricao, t.categoria, t.tipo, Number(t.valor).toFixed(2).replace('.', ','),
  ])
  const csv = [['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor'], ...rows]
    .map(row => row.map(escape).join(';'))
    .join('\r\n')

  // O BOM no começo faz o Excel reconhecer os acentos.
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
