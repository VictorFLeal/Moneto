# Moneto

[![CI](https://github.com/VictorFLeal/Moneto/actions/workflows/ci.yml/badge.svg)](https://github.com/VictorFLeal/Moneto/actions/workflows/ci.yml)

Sistema full stack de gestão financeira pessoal, com API REST em Java e Spring Boot e interface em React.

O projeto nasceu de uma necessidade real: organizar as finanças do dia a dia de um jeito simples, visual e fácil de manter.

## Demonstração

**[Abrir a demonstração](https://moneto-three.vercel.app/demo)**

Abre o sistema com dados fictícios, sem cadastro. Roda só no front-end: uma imitação da API responde no próprio navegador. O back-end completo está na pasta `backend`.

As mudanças ficam só no navegador e somem ao fechar a aba.

## Telas

![Tela inicial com extrato do mês, gráfico do saldo dia a dia, avisos e últimas transações](docs/images/inicio.png)

| Transações | Celular |
|---|---|
| ![Lista de transações com filtros](docs/images/transacoes.png) | ![Tela inicial no celular](docs/images/celular.png) |

Os dados das imagens são fictícios.

## Funcionalidades

- Cadastro e login com JWT
- Receitas, despesas e ganhos mensais fixos
- Categorias e orçamentos
- Metas financeiras e reservas
- Controle de dívidas com as estratégias Avalanche, Bola de Neve e Híbrida, com simulação mês a mês
- Dashboard, relatórios e calendário financeiro
- Módulo Business para lançamentos de negócios
- Recursos liberados por plano
- Saldo de hoje separado do previsto no fim do mês, com gráfico dia a dia
- Avisos de orçamento, saldo do mês e metas perto do prazo
- Lançamento por mensagem de WhatsApp, com OpenAI quando a frase é mais complexa

**Situação da integração com WhatsApp:** o código está pronto, mas depende de uma conta da Meta configurada e de um modelo de mensagem aprovado. Os planos são demonstrativos: não há cobrança.

## Tecnologias

| Parte | Tecnologias |
|---|---|
| Back-end | Java 17, Spring Boot 3, Spring Security, Spring Data JPA, Hibernate, Maven |
| Front-end | React, Vite, React Router, Axios, Lucide |
| Banco de dados | PostgreSQL |
| Testes | JUnit 5, Mockito, MockMvc e H2 na API; `node:test` no front-end |
| Integrações | WhatsApp Cloud API, OpenAI API |

## Arquitetura

```mermaid
flowchart LR
    Web[React] -->|HTTP + JWT| API[API Spring Boot]
    API --> DB[(PostgreSQL)]
    API --> OpenAI[OpenAI API]
    API <--> WA[WhatsApp Cloud API]
```

```
Moneto/
├── backend/             API REST
│   └── src/main/java/com/moneto/
│       ├── controller/  rotas da API
│       ├── service/     regras de negócio
│       ├── repository/  acesso ao banco
│       ├── entity/      tabelas
│       ├── dto/         dados de entrada e saída
│       └── security/    JWT e limite de requisições
├── frontend/            interface em React
└── docker-compose.yml   PostgreSQL para rodar localmente
```

## Segurança

- Senhas com BCrypt e bloqueio da conta após 5 erros
- Access token de 15 minutos e refresh token de 7 dias, invalidados ao trocar a senha
- Toda consulta filtra pelo dono, então um usuário não alcança dados de outro
- Limite de requisições por IP nas rotas de autenticação
- Webhook do WhatsApp com assinatura HMAC conferida
- Validação dos dados na entrada e erros sem detalhes internos

Como cada parte funciona e o motivo das escolhas: [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Como rodar

Requisitos: Java 17, Maven, Node.js 22.12 ou superior e Docker.

Só quer ver as telas? Rode apenas o front-end (`cd frontend`, `npm install`, `npm run dev`) e abra `http://localhost:5173/demo`.

**1. Banco de dados**

```bash
docker compose up -d
```

**2. Back-end**

Defina as variáveis de ambiente no terminal ou no IntelliJ (Run > Edit Configurations):

| Variável | Valor local |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/moneto` |
| `SPRING_DATASOURCE_USERNAME` | `moneto` |
| `SPRING_DATASOURCE_PASSWORD` | `moneto` |
| `JWT_SECRET` | um texto aleatório com pelo menos 32 caracteres |
| `WHATSAPP_DEV_MODE` | `true` (mostra o código de verificação no console) |

<details>
<summary>Variáveis para produção e integrações</summary>

| Variável | Uso |
|---|---|
| `CORS_ALLOWED_ORIGINS` | endereços do front-end, separados por vírgula |
| `FORWARD_HEADERS_STRATEGY` | `native` quando a API está atrás de um proxy (Railway, Render) |
| `APP_TIMEZONE` | fuso do servidor; o padrão é `America/Sao_Paulo` |
| `PLANS_SELF_SERVICE` | `false` impede o usuário de trocar de plano sozinho |
| `OPENAI_API_KEY` | chave da OpenAI |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | envio de mensagens |
| `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` | recebimento pelo webhook |
| `WHATSAPP_VERIFICATION_TEMPLATE` | modelo de autenticação aprovado na Meta |

</details>

```bash
cd backend
mvn spring-boot:run
```

A API sobe em `http://localhost:8080/api`.

**3. Front-end**

```bash
cd frontend
npm install
npm run dev
```

O app abre em `http://localhost:5173`. Para usar outra API, defina `VITE_API_URL`.

## Testes

API, com um banco em memória:

```bash
cd backend
mvn verify
```

Front-end, com o cálculo do saldo e a simulação das dívidas:

```bash
cd frontend
npm test
```

O GitHub Actions roda os testes das duas partes, o lint e o build em cada pull request e em cada envio para a `main`.

## Autor

Victor Freitas Leal | [GitHub](https://github.com/VictorFLeal) | [LinkedIn](https://www.linkedin.com/in/victorfreitasleal/)
