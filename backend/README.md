# Moneto Backend

Backend oficial do Moneto.

O Moneto é uma plataforma SaaS de gestão financeira desenvolvida para ajudar usuários a controlarem receitas, despesas, metas financeiras e organização pessoal em uma única solução moderna.

---

## 🚀 Sobre o Projeto

Este repositório contém toda a estrutura backend da aplicação Moneto, responsável por:

- Autenticação de usuários
- Controle financeiro
- Gestão de ganhos e despesas
- Organização de categorias
- API REST
- Persistência de dados
- Segurança da aplicação

---

## 💻 Tecnologias Utilizadas

- Java 17
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- Maven
- MySQL
- JWT Authentication

---

## 🔐 Funcionalidades

- Cadastro de usuários
- Login com autenticação JWT
- Controle de receitas
- Controle de despesas
- Ganhos mensais fixos
- Categorias financeiras
- APIs REST protegidas
- Integração com frontend
- Persistência em banco de dados

---

## 📦 Instalação

Clone o projeto:

```bash
git clone https://github.com/VictorFLeal/moneto-backend.git
```

Entre na pasta:

```bash
cd moneto-backend
```

Configure o banco de dados no:

```properties
src/main/resources/application.properties
```

Instale as dependências:

```bash
mvn clean install
```

Execute o projeto:

```bash
mvn spring-boot:run
```

---

## ⚙️ Configuração do Banco

Exemplo:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/moneto
spring.datasource.username=root
spring.datasource.password=sua_senha

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
```

---

## 🔑 Autenticação

A autenticação é realizada utilizando JWT Token.

Fluxo:

1. Usuário realiza login
2. API gera token JWT
3. Frontend utiliza token nas requisições protegidas

---

## 📌 Status do Projeto

🚧 Em desenvolvimento ativo

---

## 🏢 Sobre a LealSoft Labs

O Moneto é um dos projetos desenvolvidos pela LealSoft Labs.

A startup é focada em:

- Sistemas SaaS
- Plataformas inteligentes
- APIs modernas
- Dashboards
- Automações
- Soluções com IA

---

## 📄 Licença

Projeto privado. Todos os direitos reservados.
