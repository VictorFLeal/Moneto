# Moneto

Sistema full stack de gestão financeira pessoal, com API REST em Java e Spring Boot e interface em React.

O projeto nasceu de uma necessidade real: organizar as finanças do dia a dia de um jeito simples, visual e fácil de manter.

## Telas

<img alt="Tela do Moneto 1" src="https://github.com/user-attachments/assets/b8aeddef-43af-458c-b291-b727ff8cea9a" />
<img alt="Tela do Moneto 2" src="https://github.com/user-attachments/assets/347fdc63-619f-400d-a358-0c47bdd2f299" />
<img alt="Tela do Moneto 3" src="https://github.com/user-attachments/assets/cc7eccda-d873-454c-a95d-2b5363e4f3aa" />

## Funcionalidades

- Cadastro e login com JWT
- Receitas, despesas e ganhos mensais fixos
- Categorias e orçamentos
- Metas financeiras e reservas
- Controle de dívidas com as estratégias Avalanche, Snowball e Híbrida
- Dashboard, relatórios e calendário financeiro
- Módulo Business para lançamentos de negócios
- Recursos liberados por plano

**Em desenvolvimento:** lançamento de transações por WhatsApp com IA e envio do código de verificação de telefone.

## Tecnologias

| Parte | Tecnologias |
|---|---|
| Back-end | Java 17, Spring Boot 3, Spring Security, Spring Data JPA, Hibernate, Maven |
| Front-end | React, Vite, React Router, Axios, Recharts |
| Banco de dados | PostgreSQL |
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

- Senhas com BCrypt
- Autenticação com JWT (access e refresh token)
- Bloqueio temporário da conta após 5 tentativas de login
- Limite de requisições nas rotas de autenticação

## Como rodar

Requisitos: Java 17, Maven, Node.js 20.19 ou superior e Docker.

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
| `OPENAI_API_KEY` | opcional |
| `WHATSAPP_ACCESS_TOKEN` | opcional |
| `WHATSAPP_PHONE_NUMBER_ID` | opcional |
| `WHATSAPP_VERIFY_TOKEN` | opcional |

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

## Autor

Victor Freitas Leal | [GitHub](https://github.com/VictorFLeal) | [LinkedIn](https://www.linkedin.com/in/victorfreitasleal/)
