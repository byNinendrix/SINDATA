# SINDATA: visão do projeto e continuidade

Última análise: 21/12/2026. Base: código da árvore local, commit `ad476e6`, e verificações em [execução local](execucao-local.md). O código é a fonte de verdade; os documentos anteriores registram decisões e validações em suas respectivas datas.

Para integração com o legado, consulte o [dossiê SGS/Maker](sgs-dossie-engenharia-reversa.md) e o [checklist da análise](sgs-checklist-engenharia-reversa.md). A autenticação atual do SINDATA não comprova equivalência às permissões e ao escopo de acesso do SGS.

Padrões de navegação e máscaras reutilizáveis estão em [interface e máscaras](interface-e-mascaras.md).

**Regra permanente:** toda tela e funcionalidade atual ou futura deve ser responsiva, simples de usar e operável por teclado em computadores, tablets e smartphones. Navegação, formulários, tabelas e botões devem se adaptar a cada tela. Critérios e pendências estão em [revisão de responsividade e teclado](revisao-responsividade-acessibilidade.md) e nas instruções [AGENTS.md](../AGENTS.md).

## Objetivo e arquitetura

Aplicação de inteligência sindical integrada à base SQL Server do sistema legado SINTESE/SGS. O frontend React 18/TypeScript usa Vite, Tailwind, React Router, Axios e Lucide; o backend Node.js usa Fastify 5, TypeScript, `mssql`, Zod e JWT. O backend expõe API REST e pode servir o build estático do frontend, dependendo do diretório de trabalho e da configuração da API compilada. Cada aplicação tem seu `package.json` e lockfile.

```text
frontend/src/app             rotas e abas
frontend/src/modules         autenticação, dashboard, configurações, relatórios
frontend/src/components      layout compartilhado
frontend/src/services        cliente HTTP e token
backend/src/app.ts           plugins, rotas e arquivos estáticos
backend/src/modules          auth, dashboard, configuracoes, relatorios, reports
backend/src/database         pool SQL Server e guarda de consultas de leitura
backend/database/migrations  tabelas de modelos, catálogo e auditoria de relatórios
scripts/                     execução Windows e watchdog históricos
docs/                        regras, aceites e documentação de funcionalidades
```

## Funcionalidades implementadas no código

- Login na tabela `FR_USUARIO`, emissão de JWT e rotas protegidas. O token e o usuário ficam em `localStorage`; resposta 401 de rota protegida encerra a sessão no frontend. A autenticação contém compatibilidades legadas e exige confirmação do padrão oficial de senha antes de produção.
- Consulta de pessoas e filiações no menu **Pessoas e Filiações**: busca por nome ou CPF e exibição dos dados cadastrais e de todos os vínculos localizados. Detalhes, limites de acesso e validação: [consulta de pessoas](consulta-pessoas.md).
- Dashboard com totais de pessoas e filiações, situações, sexo, região, esfera, inconsistências e detalhamento. Consignações apresenta resumo e distribuições por região, período, situação e ente público. Regras e aceite histórico: `ORIENTACAO_REGRAS_DASHBOARD.md` e `docs/aceite-visao-contribuicao-sindical.md`.
- Configurações de associação de prédios a entes públicos estaduais, com busca e manutenção. O serviço pode criar a tabela de configuração se ausente e gravar nela; mesmo o GET de opções chama a rotina que verifica/cria a tabela.
- Gerador visual de relatórios, campos, relações, filtros e prévia. A API usa catálogo controlado; a prévia valida identificadores, relações e operadores, parametriza valores e limita resultados. Existem máscaras opcionais de CPF e nome. Modelos podem ser criados, editados, duplicados e excluídos logicamente, com propriedade vinculada ao usuário. Há logs de execução.
- O frontend possui alternativas locais para metadados/prévia e modelos quando a API falha, conforme a lógica de cada serviço; dados simulados não devem ser confundidos com dados reais. Existe também o endpoint legado `POST /api/relatorios/preview`, distinto de `POST /api/reports/preview`.

## API e dados

`GET /api/health` não verifica conexão com o banco. Além de `/api/auth/login` e `/api/auth/me`, os grupos autenticados são `/api/dashboard`, `/api/configuracoes`, `/api/relatorios` e `/api/reports`. Rotas específicas constam nos arquivos `*.routes.ts`. O dashboard e a autenticação consultam dados legados; configurações, modelos e logs podem escrever em tabelas próprias. A guarda `readOnlyGuard` aplica-se apenas às consultas que passam por ela: **não garante que toda a aplicação seja somente leitura**. Não executar migrations automaticamente sem verificar o destino e os dados existentes.

As quatro migrations em `backend/database/migrations` são scripts SQL, não um mecanismo automático. Na base configurada durante esta análise foram encontradas as tabelas de catálogo, modelos, logs, configuração e `FR_USUARIO`; isso não verifica conteúdo, versão de colunas ou permissões de escrita.

## Pendências e pontos de atenção

- Validar login e percursos autenticados, dados reais, permissões, relatórios e dashboard com conta autorizada; a verificação de 21/12 não incluiu esses fluxos.
- Confirmar padrão oficial de autenticação legada e revisar segurança para produção, incluindo dados sensíveis, permissões por perfil/campo e obrigatoriedade de máscaras. A proteção atual não impõe máscara por perfil.
- O gerador ainda não oferece exportação real nem execução completa sem limite; faltam administração do catálogo e consulta administrativa dos logs. Ver `gerador-relatorios.md` e `gerador-relatorios-backend.md`.
- O registro histórico de 29/05/2026 relata aceite e deploy de consignações, mas deixou uma checagem visual pós-reinício e monitoramento pendentes naquela ocasião. Seu estado atual precisa de confirmação operacional.
- Não foram encontrados scripts de testes automatizados nos dois `package.json`; a análise executou verificação de tipos, não uma suíte funcional.
- `README.md`, `.env.example` e scripts históricos têm pressupostos de porta/endereço divergentes da configuração atual; o script estável referencia um Node em caminho absoluto e para processos e remove logs antes de iniciar. Conferir antes de usar.

## Instruções para continuidade por pessoas e IAs

1. Leia esta visão, [execução local](execucao-local.md) e os documentos específicos do módulo afetado. Confira `git status` e alterações preexistentes antes de trabalhar.
2. Verifique o comportamento no código e registre evidências e data; diferencie funcionalidade implementada, validação feita, informação histórica e pendência ainda não confirmada.
3. Preserve dados e configurações locais. Não exponha `.env`, credenciais, tokens ou registros pessoais em documentação/logs. Não execute escrita ou migrations para testes sem necessidade e autorização adequada ao ambiente.
4. A cada mudança funcional ou operacional, atualize estes documentos e os específicos afetados, incluindo comandos, dependências, limitações e testes realizados. Não registre como validado aquilo que não foi testado.
