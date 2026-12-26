import Logo from '../components/ui/Logo'

export default function Privacy() {
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}><Logo /></div>
        <h1>Política de Privacidade - Moneto</h1>

        <p>
          O Moneto é uma aplicação de gestão financeira pessoal que permite ao usuário registrar,
          organizar e acompanhar suas receitas, despesas, metas financeiras e informações relacionadas
          à sua vida financeira.
        </p>

        <h2>Dados coletados</h2>
        <p>
          Podemos coletar informações fornecidas pelo próprio usuário, como nome, e-mail, telefone,
          dados financeiros cadastrados manualmente e mensagens enviadas pelo WhatsApp para registro
          de transações.
        </p>

        <h2>Uso das informações</h2>
        <p>
          As informações são utilizadas exclusivamente para funcionamento da plataforma, organização
          financeira do usuário, envio de confirmações e processamento de comandos enviados pelo WhatsApp.
        </p>

        <h2>Compartilhamento de dados</h2>
        <p>
          O Moneto não vende, aluga ou compartilha dados pessoais dos usuários com terceiros para fins
          comerciais.
        </p>

        <h2>WhatsApp</h2>
        <p>
          Quando o usuário opta por usar a integração com WhatsApp, as mensagens enviadas ao Moneto
          podem ser processadas para identificar receitas, despesas e outras informações financeiras.
        </p>

        <h2>Contato</h2>
        <p>
          Para dúvidas sobre privacidade, entre em contato pelo e-mail:
          <br />
          <a href="mailto:victorlealdev@gmail.com" style={styles.email}>victorlealdev@gmail.com</a>
        </p>
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--bg)',
    color: 'var(--white)',
    padding: '40px 20px',
  },
  logo: { marginBottom: 24 },
  email: { fontWeight: 600, textDecoration: 'underline', overflowWrap: 'anywhere' },
  card: {
    maxWidth: 850,
    margin: '0 auto',
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: 20,
    padding: 32,
    lineHeight: 1.7,
  },
}
