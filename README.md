# FarmOne

Aplicacao Next.js do Controle Agropecuario FarmOne.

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

Copie `.env.example` para `.env.development` e configure uma senha local:

```bash
cp .env.example .env.development
```

Inicie os servicos e prepare o banco de dados:

```bash
npm run dev:services
npm run db:migrate
```

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

Acesse `http://localhost:3000` no navegador. O Next.js carrega
`.env.development` automaticamente no modo de desenvolvimento; os servicos
Docker usam esse mesmo arquivo para configurar as portas locais.
A página inicial apresenta o FarmOne e o acesso à conta. Após entrar, o menu
superior mostra as rotas permitidas pelo perfil do usuário.

## Banco de dados local

O comando `npm run dev:services` inicia o PostgreSQL 19.0 e o Mailcatcher no
Docker usando `.env.development`. Configure `POSTGRES_PORT`, `SMTP_PORT` e
`MAILCATCHER_WEB_PORT` nesse arquivo para escolher as portas publicadas.

Com as portas padrao do exemplo, o banco fica disponivel em `localhost:5432`;
o Mailcatcher captura emails SMTP na porta `1025` e exibe as mensagens em
`http://localhost:1080`. As credenciais do banco estao em `.env.development`.
Os dados persistem no volume `postgres_data`. Para parar os servicos sem
apagar os dados, execute `npm run dev:services:stop`.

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

O menu Financeiro separa lançamentos de despesas e receitas dos cadastros de
clientes/fornecedores, categorias, formas de pagamento, centros de custo e
contas bancárias. Lançamentos podem ficar com status Aberto ou Confirmado,
iniciando como Aberto. A tela de clientes/fornecedores permite importar CSV com
separador ponto e vírgula e os dados cadastrais completos; duplicados ignorados
e linhas inválidas são apresentados no resultado. Cada tela permite cadastrar,
editar e excluir registros; as alterações ficam no histórico financeiro com
data, hora, usuário e valores
anteriores e atualizados. O histórico é armazenado em `financial_audit_log` no
PostgreSQL. O acesso ao módulo e às rotas financeiras exige uma sessão válida e
a permissão “Acessar controle financeiro”, concedida em um perfil.

A rota `GET /api/v1/status` retorna a data/hora atual e informacoes do banco.
Os testes E2E usam o servidor de producao, PostgreSQL e Mailcatcher reais;
inicie os servicos com `docker compose up -d` antes de executar `npm test`.
Em deployments Preview da Vercel, `DATABASE_URL` tem prioridade sobre as
variaveis `POSTGRES_*` e a conexao usa SSL. Sem `DATABASE_URL`, sao usadas as
credenciais locais acima.

## Scripts

- `npm run dev`: inicia o servidor de desenvolvimento
- `npm run dev:services`: inicia PostgreSQL e Mailcatcher com `.env.development`
- `npm run dev:services:stop`: para os servicos locais sem apagar os dados
- `npm run build`: gera a versao de producao
- `npm run db:migrate`: aplica as migrations do banco de dados
- `npm test`: aplica a migracao, gera o build e executa os testes E2E no servidor de producao
- `npm start`: inicia o servidor de producao
