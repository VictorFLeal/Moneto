// Canal simples entre qualquer arquivo e o componente <Feedback />, que mostra avisos e confirmações.
let listener = null

export function setFeedbackListener(fn) {
  listener = fn
  return () => { listener = null }
}

// link é opcional e vira um botão no aviso: { label, to, onClick }
const show = level => (message, link) => listener?.({ kind: 'toast', level, message, link })

export const toast = { success: show('success'), error: show('danger'), info: show('info') }

/** Devolve uma promessa com true ou false. Uso: if (!(await confirmDialog('Excluir?'))) return */
export function confirmDialog(message, action = 'Excluir') {
  return new Promise(resolve => {
    if (listener) listener({ kind: 'confirm', message, action, resolve })
    else resolve(false)
  })
}
