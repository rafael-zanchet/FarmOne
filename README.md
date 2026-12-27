# FarmZero

Aplicacao Next.js do Controle Agropecuario FarmZero.

## Tecnologias

- Next.js 16
- React 19
- CSS global
- App Router

## Como executar

Instale as dependencias:

```bash
npm install
```

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

Acesse `http://localhost:3000` no navegador.

## Banco de dados local

Copie `.env.example` para `.env.development` e configure uma senha local:

```bash
cp .env.example .env.development
```

Inicie o PostgreSQL 19.0 e o Mailcatcher no Docker:

```bash
docker compose up -d
```

O banco fica disponivel em `localhost:5432`; o Mailcatcher captura emails SMTP
na porta `1025` e exibe as mensagens em `http://localhost:1080`. As credenciais
do banco estao em `.env.development`. Os dados persistem no volume
`postgres_data`. Para parar os servicos sem apagar os dados, execute
`docker compose down`.

Configure as variaveis `SMTP_*` e `APP_URL` em `.env.development` para o envio
de confirmacoes. No desenvolvimento, as configuracoes do exemplo enviam os
emails para o Mailcatcher. Antes de usar o cadastro, crie as tabelas:

```bash
npm run db:migrate
```

Defina `ADMIN_EMAIL` em `.env.development` com o email confirmado da conta que
terá acesso total à administração. Depois de entrar, essa conta pode administrar
usuários em `/admin/usuarios` e perfis de acesso em `/admin/perfis`. Os perfis
podem receber permissões para administrar usuários e/ou perfis; somente as
permissões correspondentes liberam cada área.

O cadastro usa email e senha (minimo de 12 caracteres), envia um link de
confirmacao com validade de 24 horas e so permite login depois da confirmacao.
As senhas sao armazenadas com scrypt e as sessoes usam cookies HttpOnly.

A rota `GET /api/v1/status` retorna a data/hora atual e informacoes do banco.
Os testes E2E usam o servidor de producao, PostgreSQL e Mailcatcher reais;
inicie os servicos com `docker compose up -d` antes de executar `npm test`.
Em deployments Preview da Vercel, `DATABASE_URL` tem prioridade sobre as
variaveis `POSTGRES_*` e a conexao usa SSL. Sem `DATABASE_URL`, sao usadas as
credenciais locais acima.

## Scripts

- `npm run dev`: inicia o servidor de desenvolvimento
- `npm run build`: gera a versao de producao
- `npm run db:migrate`: aplica as migrations do banco de dados
- `npm test`: aplica a migracao, gera o build e executa os testes E2E no servidor de producao
- `npm start`: inicia o servidor de producao
