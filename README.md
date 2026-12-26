# Moneto

[![CI](https://github.com/VictorFLeal/Moneto/actions/workflows/ci.yml/badge.svg)](https://github.com/VictorFLeal/Moneto/actions/workflows/ci.yml)
![Java 17](https://img.shields.io/badge/Java-17-437291)
![Spring Boot 3.5](https://img.shields.io/badge/Spring_Boot-3.5-6DB33F)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED)
![React 19](https://img.shields.io/badge/React-19-149ECA)

API REST de gestão financeira em **Java 17 e Spring Boot 3**, com autenticação JWT, PostgreSQL e interface em React.

**[Abrir a demonstração](https://moneto-three.vercel.app/demo)** · [Ver o código da API](backend/src/main/java/com/moneto) · [Entender a arquitetura](docs/ARQUITETURA.md)

![Tela inicial com extrato do mês, gráfico do saldo dia a dia, avisos e últimas transações](docs/images/inicio.png)

> A demonstração abre sem cadastro e usa dados fictícios. Ela roda só no front-end, com uma imitação da API no navegador. Para usar a API em Java, siga [Como rodar](#como-rodar).

## O que o sistema faz

- **Transações:** receitas, despesas, lançamentos futuros e ganhos fixos que entram sozinhos todo mês
- **Saldo:** o de hoje separado do previsto para o fim do mês, com gráfico dia a dia
- **Planejamento:** orçamento por categoria, metas e cofrinho, com avisos perto do limite
- **Dívidas:** simulação mês a mês com as estratégias Avalanche, Bola de Neve e Híbrida
- **Modo Empresa:** receitas, despesas e impostos de um negócio
- **Planos:** a API libera ou bloqueia recursos conforme o plano do usuário
- **WhatsApp:** lançamento por mensagem, como "gastei 50 no mercado", com OpenAI para frases mais complexas

<details>
<summary>Ver mais telas</summary>

| Dívidas | Transações | Celular |
|---|---|---|
| ![Dívidas com estratégias de quitação](docs/images/dividas.png) | ![Lista de transações com filtros](docs/images/transacoes.png) | ![Tela inicial no celular](docs/images/celular.png) |

</details>

O código do WhatsApp está pronto, mas para funcionar depende de uma conta da Meta e de um modelo de mensagem aprovado. Os planos são demonstrativos: não há cobrança.

## Destaques do back-end

| Problema | Solução | Código |
|---|---|---|
| Um usuário trocar o ID na URL e ver dados de outro | Toda busca por ID também filtra pelo dono. Se não for dele, a resposta é 404 | [`TransactionRepository`](backend/src/main/java/com/moneto/repository/TransactionRepository.java) |
| Token vazado ou senha trocada | Access token de 15 minutos, refresh de 7 dias e versão do token, que derruba as sessões antigas | [`JwtUtil`](backend/src/main/java/com/moneto/security/JwtUtil.java) |
| Robô testando senhas | BCrypt, bloqueio por 15 minutos após 5 erros e limite de requisições por IP | [`AuthService`](backend/src/main/java/com/moneto/service/AuthService.java) |
| Dois depósitos ao mesmo tempo no cofrinho | Trava pessimista na linha, dentro de uma transação | [`ReserveRepository`](backend/src/main/java/com/moneto/repository/ReserveRepository.java) |
| Alguém fingir ser a Meta no webhook | Assinatura HMAC-SHA256 conferida sobre o corpo da requisição | [`WhatsAppSignatureValidator`](backend/src/main/java/com/moneto/security/WhatsAppSignatureValidator.java) |
| Custo e erros da IA | Regras locais tentam primeiro. A resposta da OpenAI é validada antes de salvar | [`TransactionParserService`](backend/src/main/java/com/moneto/service/TransactionParserService.java) |
| Erros em formatos diferentes | Um único `@RestControllerAdvice` responde sem expor detalhes internos | [`GlobalExceptionHandler`](backend/src/main/java/com/moneto/exception/GlobalExceptionHandler.java) |

Valores em dinheiro usam `BigDecimal`. O motivo de cada escolha está em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## API

| Recurso | Rotas em `/api` |
|---|---|
| Autenticação | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/verify-phone`, `/auth/resend-code` |
| Transações | `GET` e `POST /transactions`, `PUT` e `DELETE /transactions/{id}`, `GET /transactions/summary` |
| Cofrinho | CRUD em `/reserves`, `POST /reserves/{id}/deposit` e `/withdraw` |
| Metas | CRUD em `/goals`, `POST /goals/{id}/add-value` |
| Ganhos fixos | CRUD em `/recurring-incomes`, `GET /recurring-incomes/upcoming` |
| Orçamentos e dívidas | CRUD em `/budgets` e `/debts` |
| Empresa | CRUD em `/business/entries`, `GET /business/summary` |

Exemplo de lançamento:

```http
POST /api/transactions
Authorization: Bearer <access token>
Content-Type: application/json

{
  "descricao": "Mercado",
  "valor": 356.70,
  "tipo": "DESPESA",
  "categoria": "Alimentação",
  "data": "2026-12-03"
}
```

Com valor negativo, a validação recusa e diz qual campo está errado:

```json
{
  "timestamp": "2026-12-03T10:15:30",
  "status": 400,
  "error": "O valor precisa ser maior que zero.",
  "errors": { "valor": "O valor precisa ser maior que zero." }
}
```

## Arquitetura

```mermaid
flowchart LR
    Web[React] -->|HTTP + JWT| C[Controller]
    subgraph API[API Spring Boot]
        C --> S[Service] --> R[Repository]
    end
    R --> DB[(PostgreSQL)]
    S --> OpenAI[OpenAI API]
    S --> WA[WhatsApp Cloud API]
    WA -->|webhook assinado| C
```

```
Moneto/
├── backend/             API REST
│   └── src/main/java/com/moneto/
│       ├── controller/  recebe e devolve HTTP
│       ├── service/     regras de negócio
│       ├── repository/  acesso ao banco
│       ├── entity/      tabelas
│       ├── dto/         dados de entrada e saída, com validação
│       ├── security/    JWT, limite de requisições e assinatura
│       ├── exception/   erros do sistema e tradução para HTTP
│       └── webhook/     mensagens do WhatsApp
├── frontend/            interface em React
└── docker-compose.yml   PostgreSQL para rodar localmente
```

## Tecnologias

| Parte | Tecnologias |
|---|---|
| Back-end | Java 17, Spring Boot 3, Spring Security, Spring Data JPA, Hibernate, Bean Validation, Maven |
| Banco de dados | PostgreSQL 16 |
| Infraestrutura | Docker Compose para o banco local, GitHub Actions para integração contínua |
| Testes | JUnit 5, Mockito, MockMvc e H2 na API; `node:test` no front-end |
| Front-end | React, Vite, React Router, Axios |
| Integrações | WhatsApp Cloud API, OpenAI API |

## Testes

```bash
cd backend
mvn verify
```

- **[`ApiSecurityTest`](backend/src/test/java/com/moneto/ApiSecurityTest.java):** chama a API de verdade com MockMvc. Confere que ninguém mexe no lançamento de outro usuário, que trocar a senha derruba os tokens antigos, que o cofrinho não fica negativo e que o webhook só aceita a assinatura da Meta.
- **[`AuthServiceTest`](backend/src/test/java/com/moneto/service/AuthServiceTest.java):** bloqueio do login e limite de tentativas do código, com Mockito.
- **[`JwtUtilTest`](backend/src/test/java/com/moneto/security/JwtUtilTest.java):** tipos de token, validade e chave fraca.
- **[`LocalTransactionParserServiceTest`](backend/src/test/java/com/moneto/service/LocalTransactionParserServiceTest.java):** frases do dia a dia, com testes parametrizados.

No front-end, `npm test` confere o saldo, a simulação das dívidas e a demonstração.

O GitHub Actions roda os testes das duas partes, o lint e o build em cada pull request e em cada envio para a `main`.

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

## Próximos passos

- Migrations com Flyway no lugar de `ddl-auto=update`
- DTOs para categorias, orçamentos e ganhos fixos, que ainda devolvem a entidade
- Documentação da API com OpenAPI
- Recuperação de senha por e-mail

## Sobre o desenvolvimento

O Moneto é um projeto pessoal, criado para resolver uma necessidade minha: organizar as finanças do dia a dia. A ideia, as funcionalidades e as decisões do produto são minhas, assim como os testes de uso com a API e o banco rodando localmente. Vários ajustes nasceram desse uso, como mostrar os lançamentos futuros e os próximos ganhos fixos.

Usei o Claude Code como ferramenta de apoio, para acelerar a implementação, revisar a segurança e ampliar os testes automáticos.

## Autor

**Victor Freitas Leal**, desenvolvedor com foco em Java e Spring Boot

[GitHub](https://github.com/VictorFLeal) · [LinkedIn](https://www.linkedin.com/in/victorfreitasleal/) · victorlealdev@gmail.com
