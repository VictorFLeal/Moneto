import { Component } from 'react'

// Se uma tela quebrar, mostra uma saída em vez de deixar a página em branco.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div className="empty">
        <strong>Algo deu errado nesta tela.</strong>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Recarregar</button>
      </div>
    )
  }
}
