# Racha Conta

[![CI](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/workflows/ci.yml)
[![CodeQL](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/workflows/codeql.yml)
[![Monitoramento](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/workflows/monitoramento.yml/badge.svg?branch=main)](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/workflows/monitoramento.yml)

**Aplicação publicada:** <https://racha-conta-ic.pages.dev>

## 1. Sobre o projeto

Projeto final da disciplina de Integração Contínua da UTFPR: uma Single Page Application e, ao redor dela, um processo automatizado de validação, segurança, build, deploy e monitoramento.

O escopo da aplicação é propositalmente pequeno, porque o foco do trabalho é o processo de CI/CD.

## 2. Serviço proposto

O Racha Conta divide as despesas de um grupo, como uma viagem ou uma república, e mostra quem deve pagar a quem.

Não exige cadastro e não tem backend: os dados ficam apenas no navegador do usuário. A interface reserva um espaço para anúncios como forma de monetização.

| Participantes | Despesas | Acerto |
|---|---|---|
| <img src="docs/participantes.png" width="240" alt="Tela de participantes"> | <img src="docs/despesas.png" width="240" alt="Tela de despesas"> | <img src="docs/acerto.png" width="240" alt="Tela de acerto de contas"> |

## 3. Funcionalidades

- **Participantes:** adicionar e remover pessoas. Quem já tem despesa não pode ser removido.
- **Despesas:** informar descrição, valor, quem pagou e entre quem dividir.
- **Acerto:** ver o total gasto, o saldo de cada pessoa e as transferências necessárias para quitar tudo.
- **Persistência:** os dados continuam disponíveis ao recarregar a página.

## 4. Tecnologias utilizadas

| Finalidade | Ferramenta |
|---|---|
| Aplicação | Angular 22 e TypeScript |
| Testes unitários e cobertura | Vitest |
| Testes de ponta a ponta (E2E) | Playwright |
| Lint | ESLint com angular-eslint |
| CI/CD e monitoramento | GitHub Actions |
| Segurança | CodeQL, gitleaks, npm audit, Dependency Review e Dependabot |
| Hospedagem | Cloudflare Pages |

### Como executar

É necessário ter o Node.js 24.

```bash
npm ci
npm start
```

A aplicação fica disponível em `http://localhost:4200`.

| Comando | O que faz |
|---|---|
| `npm run lint` | Lint do código e dos templates |
| `npm run typecheck` | Checagem de tipos da aplicação e dos testes |
| `npm test` | Testes unitários |
| `npm run test:cobertura` | Testes unitários com o limite mínimo de cobertura |
| `npm run e2e` | Build de produção e testes E2E. Antes da primeira vez, execute `npx playwright install chromium` |
| `npm run build` | Build de produção |

## 5. Arquitetura da aplicação

```mermaid
flowchart LR
  T["Telas<br/>src/app/paginas"] --> S["Estado<br/>src/app/grupo.store.ts"]
  S --> D["Regras de negócio<br/>src/app/dominio"]
  S <--> L[("localStorage")]
```

- **Telas:** exibem o estado e disparam ações, sem regras de negócio.
- **Estado:** guarda o grupo com signals do Angular e salva no navegador.
- **Regras de negócio:** funções puras, sem dependência do Angular, o que facilita os testes.

Duas decisões evitam erros de cálculo:

- os valores são guardados em centavos inteiros, e não em números decimais;
- na divisão inexata, os centavos que sobram vão para os primeiros da lista. R$ 10,00 entre três pessoas vira R$ 3,34, R$ 3,33 e R$ 3,33.

## 6. Estratégia de branches e versionamento

O projeto segue o **GitHub Flow**: a `main` sempre contém uma versão publicável, e cada mudança é feita em uma branch curta que entra por pull request.

| Prefixo | Uso |
|---|---|
| `feat/` | Funcionalidades |
| `ci/` | Pipeline e automação |
| `docs/` | Documentação |

Essa estratégia foi escolhida porque há um único desenvolvedor e cada merge gera um deploy, o que dispensa branches de longa duração.

- **Commits:** seguem o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).
- **Versões:** são marcadas com [tags](https://github.com/LuisEdRodrigues/ic-projeto-final/tags) no padrão semântico, como `v1.0.0`.
- **Proteção da `main`:** um ruleset exige pull request, todos os checks aprovados, a branch atualizada e nenhum alerta grave do CodeQL. Também bloqueia push forçado e exclusão. Nem o dono do repositório pode ignorar as regras.

## 7. Pipeline CI/CD

O pipeline está em [`ci.yml`](.github/workflows/ci.yml) e roda em todo pull request e a cada push na `main`.

```mermaid
flowchart LR
  Q[Qualidade] --> B[Build]
  T[Testes] --> B
  D[Dependências] --> B
  S[Secrets] --> B
  B --> E[E2E]
  E -->|somente na main| P[Deploy]
```

| Job | O que faz |
|---|---|
| **Qualidade** | Lint e checagem de tipos |
| **Testes** | Testes unitários e limite mínimo de cobertura |
| **Dependências** | Busca vulnerabilidades e licenças incompatíveis |
| **Secrets** | Procura credenciais em todo o histórico do Git |
| **Build** | Gera o artefato e a lista de componentes (SBOM) |
| **E2E** | Testa o artefato em um navegador real |
| **Deploy** | Publica o artefato e confere se ele está no ar |

Cada etapa só começa se as anteriores passarem, então uma falha impede o deploy. Nos pull requests, o ruleset também bloqueia o merge.

O CodeQL roda em um workflow separado, [`codeql.yml`](.github/workflows/codeql.yml), porque também tem execução semanal.

## 8. Testes automatizados

**Unitários:** 113 testes cobrem as regras de negócio, o estado e as telas. Incluem casos como sobra de centavos, valores inválidos e dados corrompidos no navegador.

**E2E:** 6 cenários, executados em perfis de desktop e de celular:

- fluxo completo, do cadastro ao acerto;
- mensagens de erro nos formulários;
- acesso direto às rotas;
- tentativa de injeção de HTML pelo formulário;
- presença dos cabeçalhos de segurança;
- bloqueio de código injetado na página.

Os testes E2E usam o build de produção, com os mesmos cabeçalhos de segurança do site publicado. Quando algum falha no pipeline, o relatório e o vídeo do teste ficam disponíveis como artefato.

**Cobertura:** o pipeline falha se instruções, ramificações, funções ou linhas ficarem abaixo de **90%**. Atualmente, todas estão acima de 97%. O limite não é 100% para não incentivar testes artificiais.

## 9. Qualidade de código

- **Lint:** regras recomendadas para TypeScript e Angular, incluindo acessibilidade dos templates.
- **Análise estática:** checagem de tipos em modo estrito, inclusive nos testes, e CodeQL.
- **Critérios automáticos:** lint, tipos e cobertura são obrigatórios para o merge.
- **Ambiente consistente:** `npm ci` instala exatamente as versões do lockfile, e o `.nvmrc` fixa a versão principal do Node.js.

## 10. Segurança

| Mecanismo | Ferramenta | Por que foi escolhida |
|---|---|---|
| Análise de dependências | npm audit | Já vem com o npm e verifica o que chega ao usuário |
| Vulnerabilidades em mudanças | Dependency Review | Barra pacotes vulneráveis antes do merge |
| Atualizações | Dependabot | Abre pull requests com correções, validados pelo próprio pipeline |
| SAST | CodeQL | Gratuito para repositórios públicos e acompanha o caminho dos dados pelo código |
| Secret scanning | gitleaks e push protection | O primeiro verifica o histórico, e o segundo impede o envio de credenciais |
| Cadeia de suprimentos | SBOM e atestação de procedência | Mostram de que o artefato é feito e de onde ele veio |

### Secrets e variáveis

Não há credenciais no código. O deploy usa o ambiente `producao` do GitHub, acessível somente pela `main`:

- `CLOUDFLARE_API_TOKEN` é um **secret**, com permissão apenas para editar o Cloudflare Pages;
- `CLOUDFLARE_ACCOUNT_ID` é uma **variável**, pois identifica a conta mas não concede acesso.

### Proteção do pipeline

- **Actions fixadas por SHA:** uma tag pode ser redirecionada para código malicioso, mas um commit não muda.
- **Permissões mínimas:** cada workflow recebe apenas o acesso de que precisa.
- **Deploy isolado:** o job que usa o token instala somente a ferramenta de publicação, definida em [`deploy/`](deploy/package.json).
- **Espera de 7 dias:** o Dependabot aguarda antes de propor versões novas, pois pacotes maliciosos costumam ser descobertos em poucos dias. Correções de segurança não esperam.

### Proteção da aplicação

- **Cabeçalhos de segurança:** a [Content Security Policy](public/_headers) só permite recursos do próprio site e bloqueia a injeção de HTML e scripts.
- **Validação de dados:** o conteúdo salvo no navegador é conferido antes do uso, já que pode ter sido alterado.

## 11. Build e artefatos

O comando `npm run build` compila a aplicação para produção. No pipeline, isso acontece no job **Build**, depois das verificações de qualidade, testes e segurança.

O artefato é a pasta `dist/racha-conta/browser`:

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Página única da aplicação |
| `main-*.js` e `styles-*.css` | Código e estilos, com um hash do conteúdo no nome |
| `_headers` | Cabeçalhos de segurança do site |
| `favicon.ico` | Ícone |

O artefato é gerado **uma única vez** por execução. O E2E e o Deploy baixam esse mesmo artefato, o que garante que a versão publicada é a que foi testada.

Cada execução também guarda, por 7 dias, o relatório de cobertura e o SBOM.

## 12. Deploy

A cada merge na `main`, o job **Deploy**:

1. baixa o artefato aprovado no E2E;
2. registra a atestação de procedência, uma prova assinada de que os arquivos saíram deste repositório e deste commit;
3. publica no Cloudflare Pages;
4. confere se o site está servindo a nova versão, com novas tentativas enquanto ela se propaga.

O Cloudflare Pages foi escolhido em vez do GitHub Pages por permitir configurar cabeçalhos de segurança.

Para verificar a procedência de um arquivo do site, com o nome atual do `main-*.js`:

```bash
curl -O https://racha-conta-ic.pages.dev/main-VVLMXUTA.js
gh attestation verify main-VVLMXUTA.js --repo LuisEdRodrigues/ic-projeto-final
```

## 13. Monitoramento e observabilidade

> **CI/CD:** verifica se uma nova versão pode ser entregue.
>
> **Monitoramento:** verifica se a versão publicada continua disponível.

O workflow [`monitoramento.yml`](.github/workflows/monitoramento.yml) é agendado para cada 30 minutos e também pode ser iniciado manualmente. O site é considerado disponível quando:

- responde com sucesso em até 10 segundos;
- contém o título esperado;
- envia a Content Security Policy;
- carrega o JavaScript da aplicação.

O status 200 sozinho não basta, porque o Cloudflare Pages devolve a página inicial com esse status até para arquivos inexistentes.

```mermaid
flowchart LR
  H[Health check] -->|sucesso| V["Registra o tempo de resposta<br/>e fecha a Issue aberta"]
  H -->|3 falhas| F["Marca a execução como falha<br/>e abre uma Issue"]
```

Para demonstrar uma falha sem derrubar o site, inicie o workflow manualmente com a opção **Simular site fora do ar**.

## 14. Evidências

![Execução do pipeline na main, com todos os jobs aprovados](docs/pipeline.png)

| Evidência | Link |
|---|---|
| Pipeline completo, com deploy | [Execução na `main`](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/runs/47733127127) |
| Pull requests do projeto | [Pull requests mesclados](https://github.com/LuisEdRodrigues/ic-projeto-final/pulls?q=is%3Apr+is%3Amerged) |
| Correção de vulnerabilidade pelo Dependabot | [Pull request #7](https://github.com/LuisEdRodrigues/ic-projeto-final/pull/7) |
| Procedência dos artefatos | [Atestações](https://github.com/LuisEdRodrigues/ic-projeto-final/attestations) |
| Monitoramento com sucesso | [Execução](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/runs/47733444548) |
| Monitoramento com falha simulada | [Execução](https://github.com/LuisEdRodrigues/ic-projeto-final/actions/runs/47733501801) |
| Issue aberta pelo monitoramento | [Issue #10](https://github.com/LuisEdRodrigues/ic-projeto-final/issues/10) |

## 15. Uso de IA generativa

Este projeto foi desenvolvido com o auxílio do Claude Code, da Anthropic.

**Com IA:**

- sugestão do tema;
- todo o código do repositório: aplicação, testes, workflows e arquivos de configuração;
- proposta da estrutura do pipeline e das ferramentas, com as justificativas;
- testes locais e conferência das execuções do pipeline;
- sugestão das mensagens de commit;
- redação deste README e do roteiro do vídeo.

**Por mim:**

- decisões do projeto, como o uso do Angular, e autorização de cada etapa e commit;
- abertura, revisão e merge dos pull requests do projeto;
- configuração do GitHub e do Cloudflare, com orientação da IA;
- criação e cadastro dos secrets, aos quais a IA não teve acesso;
- validação do pipeline e do monitoramento no GitHub;
- gravação e apresentação do vídeo.
