import { AxiosError } from 'axios'
import { createDemoDb, DemoError, handleDemoRequest } from './demoApi'

const KEY = 'moneto_demo_db'

function loadDb() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || createDemoDb()
  } catch {
    return createDemoDb()
  }
}

// O Axios chama o "adapter" para enviar o pedido. Este aqui responde no próprio navegador, sem rede.
export async function demoAdapter(config) {
  const respond = (status, data) => ({ data, status, statusText: '', headers: {}, config, request: null })
  const db = loadDb()

  try {
    const data = handleDemoRequest(db, {
      method: config.method.toUpperCase(),
      url: config.url,
      body: config.data ? JSON.parse(config.data) : {},
    })
    sessionStorage.setItem(KEY, JSON.stringify(db))
    return respond(200, data)
  } catch (err) {
    if (!(err instanceof DemoError)) throw err
    // Mesmo formato de erro da API, para as telas mostrarem a mensagem normalmente.
    throw new AxiosError(err.message, AxiosError.ERR_BAD_REQUEST, config, null, respond(err.status, { error: err.message }))
  }
}
