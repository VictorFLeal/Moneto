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
| Bola de Neve | menor dívida primeiro | resultados rápidos, que motivam |
| Híbrida | a menor dívida, depois o maior juro | equilíbrio |

A projeção fica em `utils/debts.js` e simula mês a mês:

1. Soma o juro do mês em cada dívida.
2. Paga o mínimo de cada uma.
3. Usa o valor extra na ordem da estratégia. Quando uma dívida acaba, o mínimo dela passa para a próxima.

**Economia** é a diferença de juros em relação a pagar só o mínimo de cada dívida. Sem juros ela é zero, e a tela não mostra.

**E se o pagamento não cobrir os juros?** A simulação para em 600 meses e a tela avisa que a dívida não será quitada nesse ritmo.

A conta usa taxas fixas e não considera novas compras, multas ou tarifas. Os testes estão em `utils/debts.test.js`.

## 8. Front-end

| Pasta | Conteúdo |
|---|---|
| `pages` | uma tela por arquivo |
| `components` | menu, cabeçalho, gráfico do saldo e formulário de transação |
| `components/ui` | peças pequenas: logo, modal, aviso, barra de progresso |
| `services/api.js` | todas as chamadas à API |
| `services/demo.js` e `demoApi.js` | demonstração sem back-end |
| `utils` | contas, datas, sessão e exportação CSV |
| `styles/global.css` | cores, medidas e estilos comuns |

As telas são carregadas com `lazy`: o navegador só baixa cada uma quando ela é aberta.

### Demonstração

As telas não sabem que estão na demonstração. O Axios tem uma peça chamada *adapter*, que é quem envia o pedido. Na demonstração, `services/api.js` troca essa peça por outra que responde no próprio navegador:

```
tela → services/api.js → demo.js → demoApi.js (dados fictícios no sessionStorage)
```

- `demoApi.js` repete as regras do back-end que aparecem nas telas, como ganhos fixos e limites de plano. Se uma regra mudar no back-end, precisa mudar ali também.
- O `sessionStorage` vale só para a aba. O login de verdade fica no `localStorage` e não é alterado.
- O código da demonstração só é baixado quando ela é aberta.

## 9. Saldo hoje e previsto no fim do mês

A API devolve um saldo só, que soma todos os lançamentos, inclusive os de data futura. A função `monthStatement`, em `utils/finance.js`, separa o que já aconteceu do que ainda vai acontecer:

```
saldo anterior + entrou até hoje - saiu até hoje = saldo hoje
saldo hoje + lançamentos futuros do mês          = previsto no fim do mês
```

1. Parte do saldo da API e desconta os lançamentos deste mês e dos próximos. O que sobra é o saldo anterior.
2. Soma os lançamentos do mês dia a dia. O valor do dia atual é o "Saldo hoje", e o do último dia é o "Previsto no fim do mês".
3. O gráfico usa essa mesma lista de dias, então o ponto de hoje é sempre igual ao "Saldo hoje".

O previsto só aparece quando há lançamento futuro neste mês. Ele soma o que já foi registrado e não tenta adivinhar gastos.

**Por que contar em centavos?** O JavaScript só tem números aproximados. Somar centavos inteiros evita diferenças de R$ 0,01.

**Testes:** `utils/finance.test.js` confere se a conta fecha, a virada de hoje para amanhã, o saldo negativo, os centavos e meses de tamanhos diferentes. Usa o executor de testes do próprio Node, sem biblioteca extra. Rode com `npm test` na pasta `frontend`.

**Limites conhecidos:**

- Ganhos fixos futuros aparecem no calendário como "Previsto", mas não entram no "Previsto no fim do mês".
- Os orçamentos ainda contam os lançamentos futuros do mês.
- A resposta do WhatsApp chama de "Saldo atual" a soma com os futuros.

## 10. Por que o design é assim

A ideia é parecer um extrato ou caderninho de contas: valores alinhados, linhas finas e pouca cor.

- **"Saldo hoje" é o maior número da tela**, porque é a primeira pergunta de quem abre um app de finanças.
- **Linha dupla só embaixo de um total fechado**, como na contabilidade feita à mão. Ela aparece no saldo, no total por categoria e no extrato do login.
- **Logo:** um M apoiado nessa mesma linha dupla. O componente `Logo` usa a cor do texto, e o desenho cai exato nos pixels em 16px, o tamanho do ícone da aba.
- **Grafite neutro e um verde só.** O fundo não compete com os números.
- **Cor tem significado.** Quase branco é ação, verde é dinheiro entrando e seleção, âmbar é orçamento perto do limite (80% a 99%) e vermelho é limite estourado, saldo negativo ou erro. Uma despesa comum fica neutra, porque gastar não é um erro.
- **Menu fixo no computador e gaveta no celular.** Esconder o menu numa tela grande só acrescenta um clique.
- **Ícones em vez de emojis.** Emoji muda de aparência em cada sistema.
- **IBM Plex Mono nos valores e DM Sans nos textos.** Na Plex Mono, todo algarismo tem a mesma largura, então os valores se alinham. As fontes são instaladas pelo `@fontsource`, sem chamar o Google Fonts.
- **Gráfico em degraus**, porque o saldo só muda quando existe um lançamento. O trecho tracejado são os lançamentos futuros.
- **Tema escuro com superfícies sólidas.** Os brilhos e desfoques antigos competiam com os números.
- **Acessibilidade:** foco visível, modal nativo (`<dialog>`) que fecha com Esc, botões de ícone com nome e respeito a quem prefere menos animação. A entrada do extrato no login não atrasa o formulário.

As cores e medidas ficam em variáveis no início do `global.css`.

## 11. Próximos passos

- Saldo até hoje calculado na API, para valer também no plano Start e no WhatsApp
- Revisar Termos e Privacidade: envio de mensagens à OpenAI e à Meta, dados guardados e exclusão da conta
- Migrations com Flyway no lugar de `ddl-auto=update`
- Recuperação de senha por e-mail
- DTOs para categorias, orçamentos e ganhos fixos
- Trocar os estilos escritos dentro das telas antigas pelas classes do `global.css`
- Dividir as telas maiores, como Configurações e Dívidas, em componentes
