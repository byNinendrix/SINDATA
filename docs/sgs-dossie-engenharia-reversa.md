# Dossiê SGS/Maker: pessoas, professores, filiação e acesso

Investigação posterior da ficha cadastral: [ficha-cadastral-sgs.md](ficha-cadastral-sgs.md). Ela identifica o relatório Jasper chamado, seus sub-relatórios e efeitos declarados; os relatórios Maker citados neste dossiê não foram assumidos como equivalentes.

Análise inicial em 21/12/2026, conforme seção 3 de `PLAYBOOK-engenharia-reversa-maker.md` (fora deste repositório), adaptada a SQL Server 2014. Este é um recorte inicial, não uma especificação completa ou uma autorização para implementar escrita. Consulte o [checklist](sgs-checklist-engenharia-reversa.md) para cobertura e pendências.

## Escopo e método

Foram inspecionados o catálogo SQL Server, metadados Maker no banco e arquivos gerados em `C:\mmveb\Tomcat9\webapps\sintese` e `C:\mmveb\webrun\systems\sintese`. Os identificadores abaixo são IDs técnicos dos descritores, não IDs de pessoas. Consultas próprias foram limitadas a `SELECT`, metadados e agregações; não se executou SQL extraído de regras, DML, DDL ou rotinas do SGS. Não foram publicados registros individuais, credenciais, scripts XML brutos ou resultados com dados pessoais. O material bruto permanece nas fontes originais; extrações completas podem conter segredos ou dados pessoais e não devem ser publicadas indiscriminadamente.

Conexão observada: banco `SINTESE`, SQL Server `12.0.5223.6` SP2 Enterprise, collation `Latin1_General_CI_AS`, TCP no endereço de loopback IPv6 do servidor. O catálogo apresentou 430 tabelas/views no esquema `dbo`. `FR_SISTEMA` identifica `SIF` como **Gestão Sindical**; isto não é o nome do banco. Descritores de arquivo examinados declaram `ISO-8859-1`; collation SQL, encoding do arquivo e exibição do terminal são coisas distintas.

## Modelo físico confirmado

| Objeto | Evidência e significado físico | Limite |
|---|---|---|
| `dbo.PESSOAS` | PK `CPF` (`char(11)`, não nulo); `ID_PESSOA` é `bigint IDENTITY`, não nulo. Possui cadastro, contato, dados sensíveis, consentimento, anonimização e bloqueio. | Não assumir que IDENTITY seja PK ou que todos os campos possam ser expostos. |
| `dbo.FILIADO` | PK composta `CPF`, `CODIGO_EMPRESA`, `MATRICULA`, `CODIGO_PREDIO`; `ID_FILIADO` é `int IDENTITY`, com índices não únicos observados. Inclui situação, cargo, função, vínculo, associado e datas. | O nome não significa uma única filiação por pessoa nem que `ID_FILIADO` tenha constraint de unicidade. |
| `dbo.FILIADO_ASSOCIADO` | `ID_MOVIMENTO` identity; campos `ID_FILIADO`, `ASSOCIADO` (`varchar(1)`), data, usuário e motivo. Fonte do formulário de movimentos 464571310. | Não se inferiu que registre todas as mudanças. |
| `dbo.FILIADO_HISTORICO` | PK `SEQUENCIA` identity; contém `ID_FILIADO`, empresa, prédio, data e usuário. Formulário 464571335. | Cobertura temporal e condições de criação não determinadas. |
| `dbo.FICHA_FILIACAO` | PK `CPF`; contém dados pessoais e informações profissionais. | Sua função no fluxo atual não foi rastreada; não tratá-la automaticamente como cadastro mestre. |
| `dbo.SITUACAO_FILIADO`, `dbo.STATUS_FILIADO` | Catálogos com código, descrição e flag de ativo. | `SITUACAO`, `STATUS`, `ASSOCIADO` e datas não são intercambiáveis. |

O catálogo não revelou FK declarada de `FILIADO.CPF` para `PESSOAS.CPF`; `PESSOAS.CPF` é `char(11)` e `FILIADO.CPF` é `varchar(11)`. A fonte 40 de `FR_FONTEDADOS` declara `INNER JOIN` por CPF, evidência de relação lógica e de que órfãos são omitidos nessa consulta. Na cópia, leitura agregada encontrou **27.133 vínculos**, 25.111 CPFs distintos em `FILIADO`, **2 vínculos sem correspondente em PESSOAS**, 2.013 CPFs com mais de um vínculo e máximo observado de 4. `ID_FILIADO` tinha 27.133 valores distintos; é observação da cópia, não constraint. `ASSOCIADO`: -1 em 25.690 e 0 em 1.443 vínculos. Sem data de desfiliação: 25.593. Não se deve converter essas distribuições em regra universal.

Não foram encontrados triggers DML no catálogo visível para `PESSOAS`, `FILIADO` e `FILIADO_HISTORICO`, nem check constraints nessas duas primeiras e em `FILIADO_ASSOCIADO`. Essa constatação depende da visibilidade do usuário de consulta e não cobre outros objetos. Views e funções consultadas mostram regras diferentes: `vw_filiacao_cpf` seleciona vínculos com `DATADESFILIACAO IS NULL`; `vw_professores_nao_filiados` usa `dbo.EstaFiliado(CPF)='Não'` e `FALECIDO <> 'S'`. A definição de `EstaFiliado` percorre `ASSOCIADO`, sem `ORDER BY`, e o laço para ao encontrar valor diferente de -1; com múltiplos vínculos, não se deve presumir equivalência com a regra da data ou interpretar o resultado sem considerar a ordem. `SplitVinculoFiliacao` concatena códigos de empresa de vínculos sem filtrar data de desfiliação; retorna `varchar(100)`.

## Formulários, eventos e caminhos

Confirmado em `FR_FORMULARIO`, `FR_FORMULARIO_SISTEMA`, `FR_FONTEDADOS`, `FR_ACAOCOMPONENTE`, `FR_ACAO` e `FR_PARAMETRO`:

| Formulário | Fonte/chave declarada | Evidência de comportamento |
|---|---|---|
| 464570540 Cadastro de Professores | 36: `PESSOAS`, chave `CPF` | Componente 1044024: antes de inserir regra 629; antes de deletar 676; depois de inserir 658; depois de gravar 626; ao navegar 679. Há ações para vínculos, CPF, LGPD e sincronização. |
| 464570574 Professores - Grade | 64: `PESSOAS`, chave `CPF` | Botão 1044476 chama regra 620 para editar; fonte usa `:FUNCAO_sessao_varUsuarioEnte`. |
| 464570544 Vínculo Empregatício - Grade | 40: `FILIADO`, chave composta | Componente 1044161: antes de deletar 628 e depois de gravar 627. Botões 1044177 e 1044178 chamam 640 (desfiliar) e 646 (filiar). |
| 464571332 Cadastro Professor - Filiar | 139: `FILIADO`, chave composta | Depois de inserir chama 680; também há evento antes de excluir 628. |
| 464570575 Professores Filiação - Grade | 65: `FILIADO`, chave composta | Consulta une `PESSOAS`; investigar filtros adicionais de abertura. |
| 464571310 Movimento Filiação/Desfiliação - Grade | 118: `FILIADO_ASSOCIADO`, `ID_MOVIMENTO` | Exibe os movimentos; não prova completude do histórico. |

Nestes eventos o código de ação 12 foi resolvido em `FR_ACAO` como execução de regra. Fontes do cadastro 36 e vínculo 40 declaram defaults: data/inclusão e usuário corrente; a 36 inclui nacionalidade e opções adicionais; a 40 inclui `ASSOCIADO=-1`, data de sindicalização e `VINCULO=EST`. São defaults do formulário, não necessariamente defaults de banco nem política global. Em 36 a seleção condiciona muitos campos a `ANONIMIZAR`, mas também projeta `NOME1` sem a mesma condição. Isso é evidência do descritor, não prova de exposição em tela ou de autorização. Os campos `FNT_SQLUPDATE` existem nesses formulários; seu conteúdo e todos os bindings ainda precisam de análise.

`FR_MENU` estava vazio na cópia; o arquivo gerado `src/wfr/com/systems/system_sif/menu.xml` também tinha raiz vazia. Isso não prova que o aplicativo não tenha navegação: investigar menu customizado. O arquivo gerado `forms/professoresgrade/BtnEditar.actions.xml`, declarado ISO-8859-1, confirma a chamada nominal à regra 620; `forms/vinculoempregaticiograde/BtnAssociar.actions.xml` confirma chamada nominal à regra 646 e passagem de `ID_FILIADO`. Não foi estabelecida equivalência de revisão entre esses arquivos e o banco.

## Regras e transições: evidência estática

| Regra | Confirmado no XML de `FR_REGRAS.REG_SCRIPT` | Ainda não determinado |
|---|---|---|
| 620 abrir professor para editar | Usa funções de consulta e abertura de formulário; evento é acionado na grade de professores. | Todos os caminhos, parâmetros e verificações de autorização. |
| 626 após gravar professor | Contém operações UPDATE sobre `PESSOAS` e `PESSOAS_LOGIN` e referências a logs, atualização de região, óbito e sincronização de processo. | Condições, atomicidade e efeitos efetivos dos ramos/sub-regras. |
| 628 antes de excluir filiação | O XML declara DELETE em `CONGRESSO_CONGRESSISTA`, `CONSIGNACAO_DADOS` e `CONSIGNACAO_CAPA_DADOS`; um dos predicados declarados usa matrícula e prédio. | Condições de execução, transação e se outras rotinas impõem escopo mais amplo; não executar o SQL para conferir. |
| 640 desfiliar | Consulta vínculo e pessoa e declara abertura de formulário. | A operação completa de desfiliação e seus efeitos em cadeia. |
| 646 filiar | Há ramos de UPDATE de `FILIADO` e INSERT de movimento em `FILIADO_ASSOCIADO`. São declaradas atribuições de `ASSOCIADO=-1`, data atual, limpeza da data e motivo de desfiliação; em um ramo restaura `SITUACAO_ANTERIOR`. Movimento declara `ASSOCIADO='S'`, data e usuário. | Pré-condições completas, comportamento transacional e qual ramo acontece para cada caso. |
| 679 permissão para excluir | Invoca rotinas de permissões, habilitação visual, bloqueio e anonimização; usa funções de habilitar botões. | Segurança efetiva no servidor e precedência das regras. |

Os IDs internos do XML não são sempre coerentes com o catálogo: na regra 628 uma chamada nomeada `Globais - RetornPermissaoUsuario` carrega ID 351, mas o catálogo associa esse nome a 487 e ID 351 a outra regra; na 629, a chamada nomeada `Professores - AcertaContaBancaria` carrega ID 544, enquanto o catálogo associa o nome a 625 e o ID 544 a outra regra. A regra 679 referencia o nome de permissão com ID 487. **Não se sabe se o runtime usa nome, ID ou outra resolução**; não corrigir automaticamente nem concluir que uma chamada funcionou.

## Acesso, identidade e escopo

Confirmado no catálogo: `FR_USUARIO`, `FR_USUARIO_SISTEMA`, `FR_GRUPO`, `FR_USUARIO_GRUPO`, `FR_PERMISSAO` e `FR_SESSAO` existem. Grupo tem chave composta `(GRP_CODIGO,SIS_CODIGO)`; componente usa `(FRM_CODIGO,COM_CODIGO)`. Na cópia, `FR_PERMISSAO` tem duas linhas em SIF, ambas referenciando menu, nenhuma formulário; `FR_MENU` tem zero linhas. São referências sem destino encontrado no catálogo atual, não prova de concessão ou negação. Não foram expostos usuários ou composição de grupos.

Além de ACL Maker, `USUARIO_PERMISSAO` tem flags como `consulta_cadastro_professor`, `excluir_professor`, `excluir_filiacao`, `altera_cpf` e `permite_anonimizar`; `USUARIO_EMPRESA` associa usuário a empresa. A regra 487 consulta permissões pelo login e usa variáveis de sessão; a regra 516 consulta empresas pelo login e manipula `varUsuarioEnte`. A fonte 64 da grade declara: se a variável é `-1`, o predicado passa; caso contrário, utiliza `dbo.contem(dbo.SplitVinculoFiliacao(PESSOAS.CPF), variável) >= 1`. Esta é uma regra de consulta declarada para aquela grade, não evidência de proteção em todas as rotas, edição, relatórios ou integrações. Inicialização sem vínculos, significado completo de `-1`, precedência, contas administrativas, acesso direto e mecanismos do servidor permanecem **não determinados**.

O SINDATA já autentica com JWT e consulta `FR_USUARIO`, mas isso não demonstra aplicação das permissões SGS ou isolamento por ente. A análise não envolve revisão dos mecanismos criptográficos de autenticação. Antes de qualquer implementação de edição, especificar autorização no servidor, escopo por registro, efeitos colaterais, tratamento de bloqueio/anonimização e auditoria; são decisões futuras, não fatos já comprovados no legado.

## Relatórios, integrações e diferenças

`FR_RELATORIO` contém, entre outros, IDs 5 (Listagem dos Professores), 6 (Ficha Professor), 134 (Ficha Professor Web) e 137 (Pessoa-Termo de LGPD). Não foram decodificados pipelines, parâmetros e fórmulas: acesso indireto e saídas de dados ainda exigem análise. Regra 626 referencia sincronização de dados cadastrais de processo e regra 1358 é associada à sincronização com portal; contratos, destinos, execução, credenciais e tratamento de falha não foram investigados. Não afirmar que tais integrações estão ativas. O catálogo mostra quatro tarefas SIF; horários, conteúdo e relação com o recorte não foram analisados.

## Inferências e questões abertas

- **Inferido:** `PESSOAS` é cadastro central e `FILIADO` representa vínculos profissionais/sindicais: PKs, fontes e join apoiam a hipótese, mas outras entradas podem manter cópias e exceções.
- **Inferido:** o filtro da grade pretende restringir usuários por ente. O nome da variável e a consulta da regra 516 apoiam a hipótese; a produção e o consumo completos precisam ser rastreados.
- **Não determinado:** definição de professor, política de múltiplos vínculos ativos, desfiliação/reentrada, regras de dados obrigatórios, semântica de ACL ausente, autorização real em runtime, regra de precedência de referências, limites de integração e tratamento de dados sensíveis em todos os caminhos.
- **Não validado em runtime:** nenhum fluxo SGS foi executado ou observado durante a análise. A existência de evento, SQL ou permissão no catálogo não prova execução, acesso efetivo ou integridade funcional.

## Consultas reproduzíveis de leitura

Conferir base e versão antes de qualquer etapa. No SQL Server 2014, usar `sys.*`, `OBJECT_ID`, `sys.sql_modules` e `CASE` em vez de `pg_catalog`, `FILTER` ou recursos de versões posteriores. Exemplos sem dados individuais:

```sql
SELECT DB_NAME() AS banco, SERVERPROPERTY('ProductVersion') AS versao,
       DATABASEPROPERTYEX(DB_NAME(), 'Collation') AS collation;
SELECT c.name, TYPE_NAME(c.user_type_id) AS tipo, c.max_length, c.is_nullable, c.is_identity
FROM sys.columns c WHERE c.object_id = OBJECT_ID('dbo.FILIADO') ORDER BY c.column_id;
SELECT COUNT(*) AS vinculos,
       SUM(CASE WHEN p.CPF IS NULL THEN 1 ELSE 0 END) AS sem_pessoa
FROM dbo.FILIADO f LEFT JOIN dbo.PESSOAS p ON p.CPF = f.CPF;
SELECT FRM_CODIGO, FNT_CODIGO, FNT_TABELA, FNT_CAMPOCHAVE
FROM dbo.FR_FONTEDADOS WHERE FRM_CODIGO IN (464570540,464570544,464570574,464571332);
```

Para eventos, unir `FR_ACAOCOMPONENTE` a `FR_PARAMETRO` por formulário, componente, ação **e momento**; para ACL, preservar grupo e sistema; usar `LEFT JOIN` para referências ausentes. Examinar conteúdo de regras como dados e nunca executar seus comandos. Qualquer exportação bruta deve ser feita com controle de acesso e revisão de segredos/dados pessoais.
