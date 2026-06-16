# Phishing Detection Agent

## Visão geral

Este repositório implementa um fluxo de triagem de emails suspeitos e criação de issues no Jira com base em uma análise OpenAI. O agente é projetado para ser modular, testável e facilmente adaptável a diferentes provedores de email e sistemas de ticketing.


### Situação
Times de segurança precisam identificar emails de phishing entre mensagens recebidas no Gmail ou Outlook e documentar rapidamente incidentes no Jira.

### Tarefa
Construir um pipeline confiável que:
- leia emails de provedores suportados,
- normalize cabeçalhos e corpo,
- avalie o risco com OpenAI,
- crie ou anexe resultados em uma issue Jira,
- evite duplicação de tickets.

### Ação
Foram adotados estes componentes:
- `GmailProvider` e `OutlookProvider` para abstrair o acesso a provedores de email.
- `normalizeEmail()` para padronizar assunto, destinatário, corpo HTML/texto e headers.
- `OpenAiPhishingAnalyzer` para gerar uma resposta JSON estruturada com `malicious` e `summary`.
- `JiraClient` para criar issues e anexar corpo do email e screenshot opcional.
- `FileProcessedMessageStore` para persistir IDs já processados e bloquear duplicatas.
- `HtmlScreenshotClient` como recurso opcional para enviar imagens do HTML do email.

### Resultado
Um fluxo de automação pronto para GitHub com:
- código modular em `src/`, testável e com tipagem forte,
- execução segura por `DRY_RUN=true`,
- CI básico via GitHub Actions,
- configuração via `.env`,
- persistência leve para evitar reprocessamento.

## Tradeoffs e decisões arquiteturais

### Simplicidade e portabilidade
- A escolha por Node.js nativo com `fetch` e `node:test` reduz dependências externas.
- O armazenamento de IDs processados em arquivo (`data/processed-messages.json`) é suficiente para protótipos e ambientes sem banco de dados.
- Alternativa mais complexa com banco relacional ou queue worker foi descartada por custo inicial e porque o fluxo é leve.

### Robustez de análise OpenAI
- O analisador exige JSON estrito com `malicious:boolean` e `summary:string`.
- Isso reduz o risco de deriva de prompt e facilita o processamento automatizado.
- O tradeoff é uma maior chance de falha se o modelo retornar texto fora do formato; porém a validação explícita garante falha rápida e observável.

### Flexibilidade de integração
- A arquitetura suporta `gmail` ou `outlook` via variáveis de ambiente.
- A captura de screenshot é opcional para não forçar consumo de API externa quando não necessário.
- `DRY_RUN` permite validação sem gerar tickets Jira.

### Segurança e deploy
- O projeto evita hardcode de segredos e usa variáveis de ambiente para credenciais.
- O código não trata OAuth refresh; para produção, recomenda-se adicionar fluxo de refresh token e armazenamento seguro de secrets.

## Como usar

### Instalação

```bash
npm install
cp .env.example .env
```

### Execução local

```bash
npm run typecheck
npm run dev
```

Para rodar continuamente em polling:

```bash
node dist/index.js --watch
```

### Modo de validação

Para testar sem criar issues reais no Jira:

```env
DRY_RUN=true
```

### Testes

```bash
npm run build
npm test
```

## Configuração

Variáveis obrigatórias e opcionais:

- `EMAIL_PROVIDER`: `gmail` ou `outlook`
- `POLL_INTERVAL_SECONDS`: intervalo de poll em segundos
- `DRY_RUN`: `true` ou `false`
- `PROCESSED_STORE_PATH`: arquivo de persistência de mensagens processadas
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `JIRA_BASE_URL`
- `JIRA_EMAIL`
- `JIRA_API_TOKEN`
- `JIRA_PROJECT_KEY`
- `JIRA_ISSUE_TYPE`
- `GMAIL_ACCESS_TOKEN` ou `OUTLOOK_ACCESS_TOKEN`
- `HCTI_USER_ID` e `HCTI_API_KEY` (opcional)

## Estrutura do projeto

- `src/agent.ts` — orquestra a ingestão, análise e criação de tickets.
- `src/config.ts` — validação e leitura de ambiente.
- `src/index.ts` — ponto de entrada e modo polling.
- `src/types.ts` — contratos de dados compartilhados.
- `src/analysis/openai-analyzer.ts` — cliente OpenAI com análise estruturada.
- `src/attachments/html-screenshot-client.ts` — screenshot HTML opcional.
- `src/email/gmail-provider.ts` — leitura de Gmail.
- `src/email/outlook-provider.ts` — leitura de Outlook.
- `src/email/normalize.ts` — normalização de email e headers.
- `src/jira/jira-client.ts` — criação de issues e anexos Jira.
- `src/storage/file-processed-message-store.ts` — persistência de IDs processados.

## Observações de produção

Para produção, recomenda-se:
- persistência mais resiliente (banco de dados ou fila),
- autenticação OAuth com refresh tokens,
- logs estruturados e observabilidade,
- retry e tratamento de erros em chamadas externas,
- limites de taxa e circuit breaker para APIs.
