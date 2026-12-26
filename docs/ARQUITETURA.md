# Como o Moneto funciona

Este guia explica o caminho dos dados, o papel de cada pasta e o motivo das principais escolhas.

## 1. Visão geral

O sistema tem três partes, cada uma com um trabalho:

| Parte | Trabalho | Pasta |
|---|---|---|
| Front-end (React) | mostrar telas e coletar o que a pessoa digita | `frontend/` |
| API (Spring Boot) | decidir o que pode e o que não pode | `backend/` |
| Banco (PostgreSQL) | guardar os dados | criado pelo `docker-compose.yml` |

O front nunca fala direto com o banco. Tudo que roda no navegador pode ser alterado por quem está usando, então a regra que vale é sempre a da API.

## 2. O caminho de uma despesa de R$ 50

1. `TransactionModal.jsx` recebe o valor e chama `createTransaction`.
2. `api.js` coloca o token no cabeçalho e faz `POST /api/transactions`.
3. `JwtAuthFilter` lê o token e descobre quem é o usuário.
4. `TransactionController` recebe o JSON. O `@Valid` recusa valor negativo ou descrição vazia.
5. `TransactionService` aplica as regras: limite do plano, categoria e data.
6. `TransactionRepository` grava no banco.
7. A resposta volta, e a tela busca os dados de novo.

## 3. Camadas do back-end

| Pasta | Responsabilidade |
|---|---|
| `controller` | recebe e devolve HTTP, sem regra de negócio |
| `service` | regras de negócio |
| `repository` | acesso ao banco; o Spring Data cria o SQL a partir do nome do método |
| `entity` | cada classe é uma tabela |
| `dto` | formato do que entra e sai da API |
| `security` | tokens, limite de requisições e assinatura do WhatsApp |
| `exception` | erros do sistema e a tradução deles para HTTP |

**Por que separar?** Cada parte muda por um motivo diferente. Dá para testar a regra do bloqueio de login, por exemplo, sem subir servidor nem banco.

**Por que DTO e não devolver a entidade?** `User` tem o hash da senha. O DTO garante que só sai o que foi escolhido. Categorias, orçamentos e ganhos fixos ainda devolvem a entidade, com o usuário escondido por `@JsonIgnore`.

**Por que `BigDecimal` para dinheiro?** `double` guarda aproximações: `0.1 + 0.2` dá `0.30000000000000004`.

## 4. Login e tokens

No login, a API confere a senha com BCrypt e devolve dois tokens:

- **Access token (15 minutos):** vai em toda requisição.
- **Refresh token (7 dias):** só serve para pedir outro access token.

O token é assinado, não criptografado. Qualquer um consegue ler o conteúdo, mas ninguém consegue alterá-lo sem o `JWT_SECRET`.

**Por que dois?** Se o access token vazar, ele vale por pouco tempo. E a pessoa não precisa digitar a senha a cada 15 minutos.

**Como derrubar sessões?** Cada usuário tem um `tokenVersion`, que também vai dentro do token. Trocar a senha aumenta esse número, e os tokens antigos deixam de bater.

**Renovação no front:** quando a API responde 401, `api.js` pede um token novo e repete o pedido. Se várias telas recebem 401 juntas, todas esperam a mesma renovação.

**Limite conhecido:** os tokens ficam no `localStorage`, que um script malicioso conseguiria ler. O React escapa os textos e reduz esse risco. A alternativa é um cookie `HttpOnly`, que exige proteção contra CSRF.

## 5. Proteções

| Risco | O que o Moneto faz |
|---|---|
| Trocar o ID na URL para ver dado de outra pessoa | a consulta usa `findByIdAndUserId`; se não for o dono, a resposta é 404 |
| Robô testando senhas | bloqueio após 5 erros e limite por IP |
| Descobrir quais e-mails têm conta pelo login | mesma mensagem e tempo parecido para e-mail inexistente e senha errada |
| Adivinhar o código de verificação | `SecureRandom`, 10 minutos de validade e 5 tentativas |
| Alguém fingir ser a Meta e lançar gastos | o webhook confere a assinatura HMAC do corpo |
| Dois depósitos ao mesmo tempo no cofrinho | a linha fica travada durante a operação |
| SQL injection | as consultas usam parâmetros |
| Subir com chave fraca | a API não liga se o `JWT_SECRET` tiver menos de 32 caracteres |

## 6. WhatsApp e IA

1. A Meta chama `/api/webhook/whatsapp`, e a assinatura é conferida.
2. A API responde na hora e processa em segundo plano (`@Async`).
3. `LocalTransactionParserService` tenta entender a frase com regras.
4. Se não conseguir e o plano for Pro ou Business, a frase vai para a OpenAI.
5. A resposta da IA é conferida antes de salvar: valor positivo e tipo válido.

**Por que tentar regras antes da IA?** "gastei 50 no mercado" não precisa de IA. As regras são gratuitas, rápidas e sempre dão o mesmo resultado.

O Assistente e os Avisos também usam regras simples sobre os dados do usuário, não IA.

## 7. Dívidas

| Estratégia | Ordem de pagamento | Vantagem |
|---|---|---|
| Avalanche | maior taxa de juros primeiro | paga menos juros no total |
| Snowball | menor dívida primeiro | resultados rápidos, que motivam |
| Híbrida | combina as duas | equilíbrio |

Hoje esse cálculo está em `Debts.jsx`. Um próximo passo é levá-lo para a API, onde pode ser testado.

## 8. Front-end

| Pasta | Conteúdo |
|---|---|
| `pages` | uma tela por arquivo |
| `components` | menu, cabeçalho e formulário de transação |
| `components/ui` | peças pequenas: modal, aviso, barra de progresso |
| `services/api.js` | todas as chamadas à API |
| `utils` | contas, datas, sessão e exportação CSV |
| `styles/global.css` | cores, medidas e estilos comuns |

As telas são carregadas com `lazy`: o navegador só baixa cada uma quando ela é aberta.

## 9. Por que o design é assim

- **O saldo é o maior elemento da tela**, porque é a primeira pergunta de quem abre um app de finanças.
- **Cor tem significado.** Quase branco é ação, verde é dinheiro entrando e seleção, âmbar é orçamento perto do limite (80% a 99%) e vermelho é limite estourado, saldo negativo ou erro. Uma despesa comum fica neutra, porque gastar não é um erro.
- **Menu fixo no computador e gaveta no celular.** Esconder o menu numa tela grande só acrescenta um clique.
- **Ícones em vez de emojis.** Emoji muda de aparência em cada sistema.
- **Números com largura fixa** (`tabular-nums`), para os valores ficarem alinhados.
- **Tema escuro com superfícies sólidas.** Os brilhos e desfoques antigos competiam com os números.
- **Acessibilidade:** foco visível, modal nativo (`<dialog>`) que fecha com Esc, botões de ícone com nome e respeito a quem prefere menos animação.

As cores e medidas ficam em variáveis no início do `global.css`.

## 10. Próximos passos

- Migrations com Flyway no lugar de `ddl-auto=update`
- Recuperação de senha por e-mail
- Cálculo das dívidas na API, com testes
- DTOs para categorias, orçamentos e ganhos fixos
- Trocar os estilos escritos dentro das telas antigas pelas classes do `global.css`
- Dividir as telas maiores, como Configurações e Dívidas, em componentes
