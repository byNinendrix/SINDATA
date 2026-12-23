# SGS/Maker: ficha cadastral do professor

## Implementação no SINDATA

O botão **Ficha cadastral**, no resumo de Pessoas e Filiações, chama `POST /api/pessoas/ficha-cadastral` e apresenta o PDF em um diálogo, com alternativa de abertura em outra aba para impressão. A consulta exige autenticação e o mesmo tratamento de bloqueio/anonimização da consulta de pessoa: `BLOQ_DADOS` e `ANONIMIZAR` ativos impedem geração. A permissão explícita para dados completos é `USUARIO_PERMISSAO.anonimizar_cpf=0`; usuário ausente, flag nula ou qualquer outro valor resulta em ficha mascarada, conforme decisão do responsável.

Na ficha mascarada, o CPF válido mantém os três primeiros e os dois últimos dígitos (`085.XXX.XXX-66` no exemplo fictício); nomes preservam apenas parte do nome, documentos e matrícula mantêm no máximo os dois últimos caracteres identificadores, telefones mostram DDD e dois dígitos finais, CEP mostra os três primeiros dígitos, e datas válidas preservam apenas o ano. Endereço, cidade e e-mail apresentam apenas pequenos trechos; valores curtos ou em formato não reconhecido são protegidos integralmente. Campos categóricos sem máscara parcial útil continuam protegidos. A foto é omitida e os dados dos dependentes são substituídos por indicação de proteção. Os vínculos continuam listados com situação e descrições de ente/prédio. A ficha e o diálogo identificam o mascaramento. As regras da ficha não alteram as permissões ou a apresentação da consulta de pessoas existente.

O PDF usa grade de quatro colunas para o cadastro e tabelas para vínculos e dependentes. O texto é quebrado conforme a largura disponível; linhas extensas continuam em outras páginas, com identificação da seção e do vínculo em continuação. As fontes mantêm tamanhos fixos de leitura, sem encolher campos para forçar uma única folha. CPF completo com 11 dígitos recebe a formatação padrão; um CPF já mascarado é mantido como recebido.

O backend consulta todos os vínculos por CPF com junções opcionais para descrições, usa os campos corretos de mãe, complemento e prédio e apresenta `Não informado` quando faltar descrição. O PDF não contém QR Code e a rota não lê nem altera QR Codes ou chaves. O PDF é gerado em memória; após sucesso, uma transação registra em `SYS_LOGS` o login, CPF da pessoa, data/hora e IP conforme o padrão existente. Falha no PDF ou na auditoria reverte a transação e não devolve o PDF. O log de auditoria contém o CPF conforme solicitado e deve seguir as políticas de acesso e retenção aplicáveis.

As fontes Unicode incorporadas usam `@pdf-lib/fontkit`, Noto Sans, Noto Sans Arabic, Unifont e Noto Emoji. Testes de texto extraído validaram exemplos latinos, chineses, cirílicos, gregos e emoji; não se garante cobertura de todos os pontos Unicode ou a apresentação de todas as escritas complexas. Se um caractere não existir nas fontes, a geração falha com mensagem clara em vez de substituí-lo silenciosamente.

Testes locais automatizados validaram autorização, ausência/nulidade de permissão, máscaras parciais e entradas inválidas, dados corrigidos, múltiplos vínculos, campos sem descrição, registro de log simulado e falhas com rollback. O texto extraído pelo PDF.js foi conferido para identificar cortes e sobreposições em uma ficha comum de uma página e em casos com textos longos e múltiplas páginas. Amostras fictícias completas, mascaradas e extensas foram renderizadas e inspecionadas visualmente no Edge. A consulta e o PDF foram exercitados com leitura da cópia local e auditoria simulada, sem gravar no banco. Edge automatizado com respostas fictícias validou diálogo, PDF, navegação por teclado e retorno de foco em desktop, tablet e celular. A inserção real em `SYS_LOGS`, a impressão física, leitores de tela e testes em dispositivos reais continuam pendentes de validação em ambiente autorizado.

Investigação estática em 23/12/2026 da cópia local SINTESE e dos arquivos disponíveis do SGS. Foram lidos metadados e arquivos de relatório; não foram executadas regras Maker, consultas SQL extraídas delas, relatórios ou emissões, nem alterados dados. A existência de um passo no fluxo ou em um arquivo descreve o que o legado declara, não prova que ele foi executado com sucesso no ambiente em uso. Não foram registrados dados pessoais, valores de chaves ou credenciais.

## Fluxo localizado

1. No formulário **Cadastro de Professores**, código `464570540`, aba **Cad.**, o componente `1044063`, `btnImprimr`, tem rótulo **Ficha Cadastral** e dica de impressão da ficha. `BtnImprimr.actions.xml` e `FR_PARAMETRO` declaram a regra **Professores - ImprimirFicha**, passando `pCPF=CPF`. O evento no catálogo é `Ao Clicar`, ação 12, sem condição registrada em `ACC_CONDICAO`.
2. Na cópia do banco, o nome corresponde à regra `FR_REGRAS.REG_COD=655`, cujo XML também declara ID 655. A regra remove pontos e hífens do CPF e consulta `PESSOAS` para o CPF com `BLOQ_DADOS=1`. Se encontra registro bloqueado, declara alerta e retorno. No ramo sem bloqueio, não se identificou nessa regra validação explícita de CPF vazio, existência prévia da pessoa, vínculo ativo ou permissão específica de impressão; a ausência dessas verificações na regra não prova ausência delas em outros pontos do sistema.
3. No ramo que prossegue, chama **Global - RetornarURL** (chamada 542), que declara consultar `SINDICATO.URL`; chama **Globais - Gravar Logs** (482) com histórico de impressão da ficha; e prepara QR Code e chave para o formulário 500000781. A regra 482 declara inserir em `sys_logs` informações de usuário, sistema, data/hora, endereço do cliente e histórico, seguida de `commit`. A regra 655 declara atualizar `PESSOAS.QRCODE_FICHA` **e** `PESSOAS.QRCODE_CARTEIRA` para o CPF e inserir registro em `PESSOAS_CHAVE_FICHA` quando não encontrar a combinação consultada. São efeitos declarados de gravação; sua execução e tratamento de falhas não foram testados.
4. A regra 655 chama **Globais - AbrirRelatorioJasper** (1469) com nome **Ficha de Cadastro**, mapa de parâmetros `CPF` e `Usuario` (login corrente), formato `PDF` e `pAbrir=true`. A regra 1469 declara gerar um nome temporário, localizar `impressos/Ficha de Cadastro.jrxml` e chamar `ebfJasperGenerateReport`. Caso o arquivo não exista, declara mensagem de erro. Caminho exato resolvido, diretório de trabalho, comportamento do gerador, abertura no navegador e efeitos em falha não foram observados em execução.

O relatório Jasper identificado pelo nome da regra é distinto dos registros `FR_RELATORIO` **Ficha Professor** (6), **Ficha Professor Web** (134) e **Ficha Professor (2)** (203). A regra examinada não declara abertura desses relatórios; eles não foram tratados como equivalentes.

### Arquivos e versões

Fontes analisados em `C:\mmveb\Tomcat9\webapps\sintese\impressos` e `C:\mmveb\webrun\systems\sintese\Maker.Commons\impressos`:

| Papel | Arquivo |
|---|---|
| Principal | `Ficha de Cadastro.jrxml` |
| Cabeçalho | `Ficha Cadastral Cabecalho.jrxml` / `.jasper` |
| Filiações | `Ficha Cadastral FIliacao.jrxml` / `.jasper` |
| Dependentes | `Ficha Cadastral Depentendes.jrxml` / `.jasper` |

Os quatro `.jrxml` têm hashes iguais entre os dois diretórios; os `.jasper` dos três sub-relatórios também. Os dois `.jasper` principais têm hashes diferentes. A regra 1469 referencia o `.jrxml` principal, enquanto esse fonte referencia os três sub-relatórios `.jasper`. Não foi comprovado qual arquivo físico o runtime resolve em cada ambiente nem a correspondência efetiva entre cada fonte e seu compilado; por isso as constatações de layout abaixo são sobre os `.jrxml` inspecionados, não sobre uma ficha efetivamente gerada. A chamada 542 possui nome **Global - RetornarURL**, mas o XML armazenado nesse registro declara outro ID interno, 947; a resolução em runtime não foi comprovada.

## Conteúdo declarado pelo Jasper

O relatório principal é horizontal, com parâmetros `CPF` e `Usuario`. Usa `PESSOAS`, catálogos de estado civil, instrução e raça e uma seleção de `USUARIO_PERMISSAO` por login. O cabeçalho chama sub-relatório `SINDICATO` com razão social e logotipo. O principal inclui foto e QR Code da ficha e rótulos para CPF, nome, estado civil, título de eleitor, naturalidade, nacionalidade, RG e data de expedição, sexo, pai, mãe, endereço, complemento, bairro, cidade, UF, CEP, telefone, celular, grau de instrução, emissão e validade da carteira, raça, autorização de e-mail, e-mail, nascimento e idade por extenso. A seleção também inclui número do endereço e data de inclusão, mas não foram encontradas expressões de apresentação para esses dois campos no fonte.

O nome no relatório usa `ISNULL(NOME_SOCIAL, NOME)`. Diversas expressões de seleção usam a flag `USUARIO_PERMISSAO.anonimizar_cpf` e/ou `PESSOAS.ANONIMIZAR` para mascaramento, e a consulta principal exclui `BLOQ_DADOS=1`. As expressões não usam necessariamente as mesmas flags para todos os campos: por exemplo, `DataExpRg` utiliza `PESSOAS.ANONIMIZAR`; número, QR e foto são selecionados diretamente. A seleção de permissão participa por junção cruzada: sem linha para o login, a consulta declarada não produz linhas. `USUARIO_PERMISSAO.usuario` é chave primária na cópia observada. Não se conclui que toda informação esteja protegida da mesma forma nem se reproduz comportamento sem validar o contrato.

No fonte principal, os rótulos **MÃE** e **COMPLEMENTO** usam, respectivamente, as expressões `$F{Pai}` e `$F{endereco}`, embora a consulta também selecione `Mae` e `COMPLEMENTO`. É uma característica confirmada do fonte; o efeito no relatório compilado/em uso precisa ser observado. `AUTORIZAEMAIL` usa `CASE WHEN ... = 0 THEN 'Não' ELSE 'Sim'`, inclusive para nulo na semântica SQL. Não presumir que tais escolhas reflitam a intenção de negócio.

### Filiações e múltiplos vínculos

O principal passa o mapa de parâmetros ao sub-relatório **Ficha Cadastral FIliacao**, que usa `CPF`. Seu detalhe tem uma linha por registro da consulta; não há `TOP`, filtro para vínculo ativo ou `ORDER BY` declarado. Para o CPF da pessoa, a consulta faz `INNER JOIN` de `FILIADO` com `EMPRESA`, `PREDIO` pela chave de empresa/prédio e `SITUACAO_FILIADO`. Portanto, o fonte prevê várias linhas, inclusive desfiliações, mas somente quando há correspondência nos três catálogos; registros sem correspondência não são retornados. A ordem e o resultado efetivo do compilado não foram validados.

Os cabeçalhos são situação, matrícula, ente público, prédio, filiado, sindicalizado e desfiliado. A consulta calcula descrição de empresa e de prédio, filiado (`ASSOCIADO=-1` → Sim; demais valores, inclusive nulo, → Não) e datas de sindicalização/desfiliação. **No `.jrxml` inspecionado, o campo sob PRÉDIO usa `$F{DescEmpresa}`, não `$F{DescPredio}`**, apesar de este último ser selecionado. Não presumir que o prédio seja apresentado corretamente no runtime sem inspecionar o compilado ou gerar amostra autorizada.

### Dependentes

O sub-relatório de dependentes recebe CPF e usuário, consulta `DEPENDENTES`, `GRAU_PARENTESCO`, `PESSOAS` e a seleção de permissões do usuário; usa junção obrigatória com o catálogo de parentesco. O layout apresenta nome, gênero, parentesco, CPF e nascimento. A expressão `CPFDEPENDENTE` é construída de `DEPENDENTES.CPF`, que no relacionamento examinado é o CPF usado para vincular o titular; a tabela física consultada não possui coluna separada de CPF do dependente. Não interpretá-lo automaticamente como documento próprio do dependente. O mascaramento de nome e CPF menciona usuário e pessoa; a expressão de nascimento usa `PESSOAS.ANONIMIZAR` em ambos os operandos, sem a flag do usuário. A semântica efetiva das funções de mascaramento e do compilado não foi validada aqui.

## Permissões e condições

- O formulário declara a regra 679 na navegação. No XML dela, o componente `btnImprimr` é desabilitado no ramo em que o formulário não está em modo de navegação. As regras 1217 e 1153 declaram, respectivamente, desabilitar e habilitar esse componente em rotinas de bloqueio/habilitação. Seus acionamentos, precedência e efeitos efetivos dependem do estado e do runtime.
- A regra 679 chama a regra de permissão 487, incluindo a opção de consulta ao cadastro, conforme o [levantamento das abas](sgs-cadastro-professores-abas.md). Não foi encontrada nesta investigação uma permissão específica de impressão da ficha diretamente exigida pela regra 655. Isso não estabelece que qualquer usuário possa imprimi-la.
- A regra 655 bloqueia o CPF com `BLOQ_DADOS=1`; a consulta Jasper também o exclui. O relatório usa `anonimizar_cpf` por usuário e `ANONIMIZAR` da pessoa em várias expressões, com diferenças descritas acima. Não foi validado comportamento em ausência de usuário de permissão, pessoa inexistente, erro durante gravação ou relatório vazio.
- Não há prova de transação única envolvendo log, QR, chave e PDF. O log declara `commit` próprio. Cancelamento, falhas parciais, arquivos temporários e retenção dependem de validação e decisão antes de implementação.

## Comparação com o SINDATA

| Conteúdo | Situação atual |
|---|---|
| Identificação, nome social, documentos, contatos, endereço, estado civil, raça e instrução | Disponíveis na consulta atual; a tela mantém nome e nome social separados, enquanto o Jasper seleciona um nome preferencial. Os rótulos Pai/Mãe e Endereço/Complemento não devem ser assumidos equivalentes aos erros de expressão do fonte. |
| Foto | Endpoint autenticado próprio para `PESSOAS.FOTO_IMG`; não é incorporada ao JSON de detalhe. |
| Filiações | São retornados todos os vínculos por CPF, inclusive sem descrições de catálogo, usando `LEFT JOIN`; a tela preserva situação desconhecida. O Jasper usa junções obrigatórias e seu `CASE` classifica qualquer valor diferente de `-1` como Não. |
| Dependentes | Há consulta por CPF com nome, sexo, nascimento e parentesco, paginada. Não há CPF próprio do dependente identificado. |
| Sindicato, logotipo e QR da ficha | O banco contém os campos usados no relatório, mas a consulta de Pessoas não fornece o cabeçalho nem `QRCODE_FICHA` para uma ficha PDF. A emissão existente de carteirinha é outro fluxo e não substitui automaticamente essas regras. |
| Autorização de e-mail e idade por extenso | `PESSOAS.AUTORIZAEMAIL` e a expressão da idade aparecem no Jasper; não foram identificados na resposta atual de detalhe. A consulta possui campos de contato e outras autorizações, que não devem ser tratados como equivalentes sem confirmação. |
| Autorização e anonimização | Consultas atuais exigem autenticação e excluem registros bloqueados ou anonimizados; a correspondência completa com as permissões SGS de consulta/impressão e o mascaramento por usuário não foi implementada nem comprovada. |

## Decisões e validações levantadas antes da implementação

1. Confirmar com o responsável se uma futura ficha deve reproduzir os campos e a aparência do relatório ou corrigir as expressões de mãe, complemento e prédio, preservar códigos desconhecidos e incluir todos os vínculos mesmo quando faltam catálogos.
2. Definir permissão de impressão, tratamento de anonimização por usuário/pessoa, dados de dependentes e apresentação de pessoa bloqueada ou sem linha de permissão.
3. Decidir se log, QR Code, chave e gravações em `PESSOAS`, inclusive `QRCODE_CARTEIRA`, são exigidos no SINDATA, além de política de falha e cancelamento. A geração do PDF não deve iniciar antes dessas decisões e da autorização do responsável.
4. Confirmar fonte e versão realmente usadas no ambiente pretendido e comparar o resultado visual do Jasper com um caso autorizado, incluindo múltiplos vínculos, nulos, ausência de catálogos, dependentes e estados de permissão. Nenhuma ficha foi gerada nesta investigação.
