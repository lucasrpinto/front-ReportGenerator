# Report Generator Plus

Aplicacao web para gerar relatorios dinamicos a partir de uma solicitacao em linguagem natural. O usuario faz login, descreve o relatorio desejado, visualiza uma previa dos dados em tabela e exporta o resultado em PDF ou Excel.

## Funcionalidades

- Autenticacao por email e senha.
- Rotas protegidas para usuarios autenticados.
- Criacao de pre-visualizacao de relatorios a partir de um prompt.
- Exibicao de metadados do relatorio, periodo, quantidade de linhas e valor total.
- Renderizacao dinamica de colunas e linhas retornadas pela API.
- Exportacao do relatorio em PDF ou Excel.
- Tratamento de erros retornados pela API.

## Tecnologias

- React 18
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui e Radix UI
- React Router
- TanStack React Query
- Framer Motion
- Vitest
- Playwright

## Requisitos

- Node.js instalado
- npm ou Bun
- API backend disponivel para autenticacao e geracao dos relatorios

## Configuracao

Crie ou ajuste o arquivo `.env` na raiz do projeto com a URL base da API:

```env
VITE_API_BASE_URL=
```

Se a variavel nao for definida, as requisicoes serao feitas usando a propria origem da aplicacao.

## Endpoints Utilizados

A aplicacao consome os seguintes endpoints:

- `POST /api/auth/login`: autentica o usuario e retorna o token de acesso.
- `POST /api/reports/preview-dynamic`: gera a pre-visualizacao do relatorio.
- `POST /api/reports/generate-dynamic/from-history`: gera o arquivo final a partir do historico da pre-visualizacao.
- `GET /api/reports/dynamic-history`: busca o historico de relatorios dinamicos.

## Instalacao

Instale as dependencias:

```bash
npm install
```

Ou, usando Bun:

```bash
bun install
```

## Executando em Desenvolvimento

```bash
npm run dev
```

Com Bun:

```bash
bun run dev
```

Depois, acesse a URL exibida no terminal pelo Vite.

## Scripts Disponiveis

- `npm run dev`: inicia o servidor de desenvolvimento.
- `npm run build`: gera a versao de producao.
- `npm run build:dev`: gera build usando o modo de desenvolvimento.
- `npm run preview`: executa uma previa local do build.
- `npm run lint`: executa o ESLint.
- `npm run test`: executa os testes com Vitest.
- `npm run test:watch`: executa os testes em modo observacao.

## Estrutura Principal

```text
src/
  context/
    AuthContext.tsx      # Contexto de autenticacao
  lib/
    report-api.ts        # Integracao com a API de relatorios
  pages/
    Login.tsx            # Tela de login
    Index.tsx            # Tela principal de geracao de relatorios
    NotFound.tsx         # Pagina de rota nao encontrada
  components/
    ui/                  # Componentes de interface
```

## Fluxo de Uso

1. O usuario acessa a tela de login.
2. A aplicacao autentica na API e armazena o token no `localStorage`.
3. O usuario descreve o relatorio desejado.
4. A aplicacao envia o prompt para a API e exibe a pre-visualizacao.
5. O usuario escolhe o formato de exportacao.
6. A aplicacao gera e baixa o arquivo final.

## Build de Producao

```bash
npm run build
```

Os arquivos finais serao gerados na pasta `dist/`.
