# SGS: abas do Cadastro de Professores e implementação no SINDATA

## Implementação de consulta no SINDATA

Após o levantamento abaixo, as áreas de consulta foram implementadas na tela Pessoas e Filiações. A busca permanece fora das áreas; foto, identificação e carteirinha ficam no resumo persistente, e o cadastro e os vínculos têm áreas próprias. Eventos e atuação e documentos agrupam suas fontes em subáreas. As consultas carregam dados sob demanda, em páginas de até 50 registros; tabelas largas possuem rolagem horizontal acessível por teclado. Setas, Home e End navegam entre as áreas. As consultas não incluem gravação, abertura, download ou exclusão de documentos.

As consultas são `POST /api/pessoas/abas/:aba`, autenticadas como as consultas existentes de Pessoas e Filiações, por decisão do responsável. O servidor valida o CPF, busca a pessoa não bloqueada e não anonimizada, aplica o mesmo filtro em cada consulta e não aceita ID de pessoa do cliente. Para fontes por `ID_PESSOA`, recusa identificadores ausentes ou associados a mais de uma pessoa. Resultados não são armazenados em cache. Erros de acesso ou de fonte são apresentados como indisponibilidade, sem transformar falha em lista vazia. A navegação troca ou cancela a consulta ao mudar de pessoa ou aba.

As abas implementadas consultam as fontes confirmadas abaixo: eventos e convênios, atividades culturais, representação sindical, dependentes, movimentação financeira anual, documentos gerados, anexos e logs de acesso. A função sindical exibe o código quando a descrição for ausente ou ambígua; os históricos não são filtrados pelo estado ativo do catálogo. Documentos exibem apenas metadados, sem conteúdos, GUIDs ou caminhos físicos. Na movimentação financeira, a agregação é por ente, matrícula e ano, incluindo os valores mensais e o total; não se infere quitação.

**Documentos de processos:** por decisão posterior do responsável, os anexos são consultados pelo `ID_PESSOA`, inclusive quando o CPF do cadastro de processos diverge. A divergência é sinalizada sem expor o outro CPF; ausência de cadastro ou CPF não verificável também é informada. IDs ausentes ou ambíguos, fonte alterada ou tipos não confirmados bloqueiam a consulta. A view tem metadados `int` divergentes da origem `bigint`; por isso a API verifica a definição e consulta a tabela física equivalente, sem modificar a view. Detalhes e limitações estão na investigação abaixo.

Na validação inicial foram exercitadas as oito consultas então disponíveis no SQL Server de desenvolvimento, inclusive documentos gerados sem registros, e a resposta de indisponibilidade de processos; a validação posterior da consulta de processos consta abaixo. Testes automatizados cobrem autenticação, filtros, paginação, fontes indisponíveis e IDs ambíguos; não foram feitos testes de escrita no SGS. O comportamento em outros ambientes depende das permissões e da existência das mesmas fontes. As informações de dependentes, representação, finanças e logs são sensíveis; o uso da mesma autorização geral de Pessoas não equivale a uma validação das permissões específicas do SGS, que continua pendente para eventual endurecimento futuro.

Levantamento estático do formulário Maker **464570540**, realizado no ambiente local, com consultas próprias somente de leitura ao catálogo e aos metadados. Foram examinados o formulário pai e os subformulários em `FR_FORMULARIO`, `FR_FONTEDADOS`, `FR_ACAOCOMPONENTE`, `FR_PARAMETRO`, `FR_REGRAS`, os descritores em `C:\mmveb\Tomcat9\webapps\sintese\src\wfr\com\systems\system_sif\forms` e as definições de views na cópia SQL Server. Os comandos embutidos no Maker e as regras não foram executados. O conteúdo de arquivos e de pessoas não foi consultado. Uma propriedade no XML confirma uma declaração do legado, não a execução efetiva ou a autorização em runtime. A equivalência de versão entre arquivos e banco não está comprovada.

## Resumo da proposta

O levantamento propôs manter pesquisa, identificação, foto, indicador e carteirinha e organizar o detalhe da pessoa em **Cadastro e Filiações**, **Eventos e Convênios**, **Atividades Culturais**, **Representação Sindical**, **Dependentes**, **Movimentação Financeira**, **Documentos Gerados**, **Documentos Anexados**, **Documentos de Processos** e **Acessos ao Aplicativo**. A implementação posterior seguiu essa organização. **Localizar** permanece como pesquisa da página, em vez de duplicar a busca dentro de cada pessoa; a equivalência com todas as opções do Maker ainda precisa ser validada.

O levantamento original propôs blocos de consulta após selecionar a pessoa, com estados de carregamento, vazio e erro. As tabelas ou views abaixo não comprovam permissões específicas do SGS; a implementação usa a autorização geral de Pessoas conforme decisão posterior do responsável. Não são expostos senhas, hashes, chaves de autenticação ou caminhos físicos.

| Aba SGS | Subformulário / fonte | Identificador passado pelo pai | SINDATA no levantamento original |
|---|---|---|---|
| Cad. | 464570540 / 36 `PESSOAS`; grade 464570544 / 40 `FILIADO` | `PESSOAS.CPF`; grade `FILIADO.CPF=CPF` | Parcialmente existente, com detalhe, categorias, vínculos e carteirinha. |
| Evt. & Conv. | 500000874 / 543 `PESSOAS_EVENCONV` | `PESSOAS_EVENCONV.ID_PESSOA=ID_PESSOA` | Não implementada. |
| Ativ. Cult. | 500000744 / 450 `PESSOAS_ATIVIDADE_CULTURAL` | `CPF` | Não implementada. |
| Rep. Sind. | 500000650 / 380 `PESSOAS_REPRE_SINDICAL` | `CPF` | Não implementada. |
| Dep. | 464570598 / 81 `DEPENDENTES` | `CPF` | Não implementada. |
| Mov. Fin. | 464570571 / 62 `vw_consignacao_anual_professor` | `CPF` | Não implementada por pessoa. Existem outras visões financeiras no sistema, sem equivalência automática. |
| Doc. Ger. | 464570608 / 93 `PESSOAS_DOCUMENTOS` | `cpf` | Não implementada. |
| Doc. Anex. | 464570609 / 94 `PESSOAS_DOCUMENTOS_ANEXO` | `id_pessoa=ID_PESSOA` | Não implementada. |
| Doc. Proc. | 500000503 / 240 `vw_pessoas_documentos_processos` | `id_pessoa=ID_PESSOA` | Não implementada. |
| Logs Acessos APP | 500000518 / 251 `SYS_LOGS_APP` | `CPF` | Não implementada. |
| Localizar | Aba padrão do formulário pai; fonte 36 | Pesquisa de pessoas | Busca por nome/CPF existente; opções gerais do Maker não reproduzidas. |

## Cad. e filiações

**Confirmado:** a fonte 36 declara `PESSOAS` com chave `CPF`. Seus componentes incluem identificação, foto `FOTO_IMG`, contato/endereço, dados bancários, campos de LGPD, datas de emissão e validade, modelo da carteira e a grade de vínculos. A grade 1044056 abre o subformulário 464570544 com `FILIADO.CPF=CPF`; fonte 40 usa chave composta `CPF;CODIGO_EMPRESA;MATRICULA;CODIGO_PREDIO`. A API atual consulta `PESSOAS`/`FILIADO` e catálogos, mostra os vínculos, dados pessoais e foto e oferece prévia/emissão de carteirinha. A emissão é operação de gravação separada; não classificar toda a tela como somente leitura. Veja [consulta de pessoas](consulta-pessoas.md) e [carteirinha](carteirinha-sgs.md).

O formulário declara campos adicionais de acesso, imagem de conta e senha web. Sua presença não autoriza expor credenciais ou hashes; parte desses dados não está implementada. O `FNT_SQLSELECT` contém tratamento de anonimização para vários campos, mas também seleciona outros sem a mesma expressão: não concluir proteção abrangente a partir disso. O cadastro declara ações de filiação, mensagens, impressão, sincronização, CPF e LGPD. Não se reproduzem esses efeitos nesta proposta.

## Eventos e Convites

**Confirmado:** grade 1074841 passa `ID_PESSOA` ao subformulário 500000874. A fonte 543 seleciona `PESSOAS_EVENCONV.ID_REGISTRO`, `ID_PESSOA`, `QUANTIDADE`, `DATA_LANCAMENTO`, `ID_EVENTO_DESC`, `OBSERVACAO`. O componente de evento usa `CAD_EVENTO_DESCRIMINACAO.ID` → `DESCRIMINACAO_EVENTO` e restringe o seletor a `ATIVO <> 0`; não se deve filtrar automaticamente o histórico por evento ativo. `ANO` e `TIPO` existem fisicamente, mas não foram selecionados nessa fonte, portanto não são campos confirmados da grade.

O evento ao modificar o seletor chama a regra 1489, que declara preencher quantidade 1 e data atual. Antes de inserir, 1491 verifica identificadores e consulta registros da mesma pessoa/evento; seu ramo declara mensagem de duplicidade. A suspensão efetiva da inclusão, demais exceções e autorização não foram validadas. **Proposta:** listar evento, quantidade, lançamento e observação por `ID_PESSOA`, com descrição do catálogo e código preservado quando não houver correspondência; sem inserir ou alterar.

## Atividades Culturais

**Confirmado:** grade 1066578 usa `PESSOAS_ATIVIDADE_CULTURAL.CPF=CPF`; subformulário 500000744, fonte 450, chave `SEQUENCIAL`. A fonte seleciona registro, usuário, atividade, coordenador, classificação e ativo. Os seletores apontam para `ATV_CULTURA_ATIVIDADE.ATIVIDADE`, `ATV_CULTURA_COORDENADOR.NOME` e `ATV_CULTURA_CLASSIFICACAO.DESCRICAO` como chave e descrição. Os defaults do formulário para inclusão são ativo, data/hora e usuário atual; depois de gravar há regra de atualização/mensagem 1196. Não se infere que cadastro histórico com catálogo ausente seja inválido.

**Proposta:** listar os valores armazenados para o CPF, sem aplicar defaults de inclusão nem interpretar inatividade como exclusão. Atividades e participação podem ser informações sensíveis no contexto e exigem autorização específica a definir.

## Representação Sindical

**Confirmado:** grade 1044127 filtra `PESSOAS_REPRE_SINDICAL.CPF=CPF`; subformulário 500000650, fonte 380, chave composta `CPF;COD_FUNC_REP_SIND;ID_FILIADO`. Os campos são função, vínculo, início, fim e anos. O seletor de função consulta `FUNCOES_REPRE_SINDICAL.CODIGO/DESCRICAO`; o catálogo tem PK na descrição, não garantia de unicidade do código. O seletor de vínculo filtra `FILIADO.CPF=:CPF` e liga `PREDIO` por empresa e prédio; `ID_FILIADO` não tem constraint única observada. Evitar joins que multipliquem resultados ou escolham uma descrição arbitrária.

A alteração de anos chama a regra 608, que declara calcular data final a partir da inicial, observando modo de navegação; não reproduzir sem validar as condições. Após gravar, chama 1196. **Proposta:** listar função, vínculo e período, mantendo códigos quando a descrição for ausente ou ambígua. A informação pode revelar atuação sindical e exige cuidado reforçado de acesso.

## Dependentes

**Confirmado:** grade 1044129 passa `DEPENDENTES.CPF=CPF`, referente à pessoa selecionada. Subformulário 464570598, fonte 81, chave `SEQUENCIA`, seleciona nome, sexo, nascimento, parentesco e idade calculada por `dbo.idadeextenso`. `GRAUPARENTESCO` usa `GRAU_PARENTESCO.CODIGO/DESCRICAO`, cuja chave física é `CODIGO`. Depois de gravar, chama 1196. O CPF da linha é o vínculo com o titular no filtro; não presumir que seja um documento próprio do dependente.

**Proposta:** relação de dependentes com nome, parentesco, nascimento e sexo quando autorizado; manter código sem correspondência. Os dados referem-se a terceiros e podem incluir menores: limitar acesso e finalidade.

## Movimentação Financeira

**Confirmado:** grade 1044057 passa `vw_consignacao_anual_professor.CPF=CPF`; subformulário 464570571, fonte 62, agrega valores por empresa, matrícula, CPF e ano, com colunas mensais e total. O `INNER JOIN` com `EMPRESA.CODIGO` fornece descrição. A view física soma `CONSIGNACAO.VALOR` por empresa, matrícula, CPF, prédio, ano e mês; a fonte Maker depois agrega sem `CODIGO_PREDIO`, de modo que prédios podem ser reunidos na mesma linha. O botão 1044120 chama a regra 1069 e o relatório `Listagem Arrecadação Anual Professor` por CPF.

**Proposta:** consulta por CPF com ano, ente, matrícula, valores mensais e total, reproduzindo explicitamente o agrupamento; não deduzir natureza do desconto ou quitação. Valores financeiros exigem autorização própria e validação da semântica e dos casos sem catálogo correspondente.

## Documentos Gerados

**Confirmado:** grade 1044065 passa `PESSOAS_DOCUMENTOS.cpf=CPF`; subformulário 464570608, fonte 93, chave `sequencial`. Exibe título, data, usuário e matrícula; a fonte usa `PESSOAS_DOCUMENTOS.guid_arquivo = DOC_PADRAO_PESSOA.guid` para obter `nome_arquivo`, além de selecionar conteúdo `documento`. O botão 1044826 chama a regra 653, que declara abrir relatório usando CPF e GUID. Não é necessário retornar conteúdo integral para listar os metadados.

**Proposta:** lista inicialmente limitada a metadados autorizados; visualização e impressão somente após definir permissões, finalidade e tratamento do conteúdo potencialmente sensível.

## Documentos Anexados

**Confirmado:** grade 1044068 filtra `PESSOAS_DOCUMENTOS_ANEXO.id_pessoa=ID_PESSOA`; subformulário 464570609, fonte 94. A chave física é `(id_pessoa, anexo_arquivo)`; `guid`, descrição, data, usuário e caminho também existem. O botão de importação 1044066 chama a regra 92, que declara upload e criação de diretório; o botão 1044829 chama `Anexos_Download` (87) com GUID. Antes de deletar, o formulário declara a regra 94, que contém remoção de arquivo e chamada de log. Esses efeitos não foram executados.

**Proposta:** listar nome, descrição, data e usuário apenas após autorização; não expor caminho físico nem permitir upload, download ou exclusão até validar regras, localização e controle por pessoa. O GUID não deve ser tratado como autorização suficiente.

## Documentos de Processos

### Consulta implementada por decisão do responsável — 23/12/2026

O responsável determinou que divergência de CPF, por si só, não deve bloquear a consulta por `ID_PESSOA`. A API obtém o ID a partir do CPF da pessoa selecionada em `SINTESE.dbo.PESSOAS`, sem recebê-lo do cliente. Ela exige ID não nulo e único em `PESSOAS` e bloqueia quando o mesmo ID corresponde a mais de um cadastro `i9_sintese.dbo.CRQ_PESSOA_FIS_JUR`. O CPF associado no cadastro de processos é comparado sem pontuação e não é enviado à interface. CPF diferente gera aviso; cadastro ausente ou CPF não verificável gera aviso específico. A escolha de usar o ID não corrige nem comprova a titularidade dos anexos divergentes.

**Mensagens de situação:** a resposta diferencia `sem_cadastro` (nenhum cadastro de processos com o ID), `nao_informado` (CPF nulo ou vazio), `formato_nao_comparavel` (após remover pontuação e espaços, não há 11 dígitos), `divergente` e `igual`. Quando não há cadastro nem documentos no ID, a interface informa ambos em uma única mensagem; se há documentos sem cadastro, mostra os documentos e sinaliza a ausência de cadastro. Uma falha de consulta continua sendo erro 503, nunca lista vazia. A ausência de cadastro pelo ID não afirma que não exista outro cadastro com CPF correspondente e ID diferente. A checagem de formato não valida dígitos verificadores.

Na investigação da mensagem anterior, uma busca de leitura na cópia local encontrou uma única possível correspondência para a pessoa da imagem: não havia cadastro de processos nem documentos para o ID dessa pessoa. Nenhum identificador ou dado pessoal foi registrado. Foram testadas as classificações com dados sintéticos, a API local para o caso vazio e para a amostra com divergência, e a renderização das mensagens. A conferência visual e interativa permanece pendente por indisponibilidade do navegador.

Antes da leitura, a API verifica se a definição da view continua sendo a projeção simples da tabela `i9_sintese.dbo.PESSOAS_DOCUMENTOS_ANEXO` identificada no levantamento e se os três IDs físicos permanecem `bigint`. Caso a definição, os tipos ou o acesso aos metadados/fontes não possam ser confirmados, retorna indisponibilidade. Após essas verificações, consulta diretamente a tabela física com o ID da pessoa para evitar depender dos metadados `int` da view; alterações futuras na view exigem nova análise. Os resultados são paginados e limitados a nome, descrição, data e usuário. O GUID é usado apenas para ordenação estável e não é retornado. Não há download nem abertura.

Na cópia local, a consulta retornou os dois anexos da amostra pelo ID e sinalizou CPF divergente; uma segunda pessoa sem anexos retornou lista vazia. Os valores retornados foram comparados à tabela física para a pessoa selecionada, sem registrar conteúdo ou identificadores. Uma comparação SQL sintética de dois `bigint` acima do limite de `int` foi bem-sucedida; ela não substitui teste da view ou da API com dados reais fora desse limite. Testes automatizados cobrem paginação, avisos, ID ambíguo e bloqueio para definição ou tipos incompatíveis. A versão e as permissões das fontes precisam ser validadas em cada ambiente de destino.

### Investigação complementar — 23/12/2026

**Resultado histórico:** a relação declarada pelo Maker foi identificada, mas os dados da cópia local não comprovavam que os dois cadastros identificassem a mesma pessoa. A aba ficou bloqueada até a decisão posterior descrita acima. Não se alteraram dados nem foram executadas regras Maker.

**Evidências da relação declarada:**

- No SINTESE, a propriedade `Parametros` da grade 1044110 do formulário 464570540 é `vw_pessoas_documentos_processos.id_pessoa=ID_PESSOA`, com subformulário 500000503 e fonte 240. A view lê os anexos de `i9_sintese.dbo.PESSOAS_DOCUMENTOS_ANEXO`, sem fazer qualquer ligação com CPF ou cadastro de pessoa.
- Na base `i9_sintese`, a grade 1032716 do formulário 464570534, **Cadastro de Associados - Favorecidos**, passa `PESSOAS_DOCUMENTOS_ANEXO.id_pessoa=ID_PESSOA` ao subformulário 464570609, cuja fonte 133 é a tabela de anexos da própria base. O cadastro usa `CRQ_PESSOA_FIS_JUR`, que possui `CRQ_CAD_CPFCNPJ` e `ID_PESSOA`. A fonte 156 também declara relação entre `CRQ_PESSOA_FIS_JUR.ID_PESSOA` e o ID dos anexos.
- As regras da base `i9_sintese` 561 (**SincronizarDadosCadastraisProcesso**) e 563 (**AtualizandoIDPessoa**) declaram consultar uma conexão adicional por CPF e atribuir valores de `PESSOAS.ID_PESSOA` a `CRQ_PESSOA_FIS_JUR.ID_PESSOA`. Há condições e detalhes de conexão/execução não validados; essas declarações não comprovam que a sincronização ocorreu ou que cada anexo histórico permaneceu associado à pessoa correta.
- A ação de download do subformulário do SINTESE declara a regra `Anexos_Download` pelo GUID; sua implementação nessa cópia consulta tabela sem qualificação da base externa. Não há comprovação de que ela abra os mesmos arquivos da view. Download e exclusão estão fora do escopo desta entrega.

**Tipos e consistência observados:**

- `SINTESE.dbo.PESSOAS.ID_PESSOA`, `i9_sintese.dbo.CRQ_PESSOA_FIS_JUR.ID_PESSOA` e `i9_sintese.dbo.PESSOAS_DOCUMENTOS_ANEXO.id_pessoa` são `bigint`. A coluna correspondente nos metadados de `SINTESE.dbo.vw_pessoas_documentos_processos` é `int`, embora a definição da view selecione a coluna diretamente, sem `CAST`. A consulta de leitura `SQL_VARIANT_PROPERTY` indicou `bigint` para os valores observados tanto na view quanto na tabela; nenhum dos dois registros estava fora da faixa de `int`. Isto é compatível com metadados de view desatualizados, mas a causa histórica não foi comprovada. Nenhuma atualização da view foi executada; faltam testes do comportamento dos clientes e da view com IDs fora da faixa de `int`.
- Na cópia local examinada, a tabela externa tinha dois anexos com um mesmo ID. Ambos encontraram uma única pessoa por esse ID em cada cadastro, mas os CPFs desses cadastros eram diferentes nos dois registros, inclusive após remover pontuação e espaços. Nenhum CPF, nome, identificador ou conteúdo de documento foi registrado. Esse resultado é apenas evidência sobre a cópia e não estabelece qual cadastro ou documento está correto.
- Não foi encontrada chave estrangeira declarada para a tabela de anexos entre as bases; `ID_PESSOA` não aparece como índice único observado em `SINTESE.dbo.PESSOAS` nem no cadastro `CRQ_PESSOA_FIS_JUR`. A ausência de constraints observadas depende das permissões de visualização do catálogo.

**Pendências:** apurar a origem das divergências e a sincronização dos cadastros, validar configuração, permissões e versão no ambiente de destino, e avaliar o comportamento da view com tipos divergentes. Contagens ou coincidência de IDs, por si só, não comprovam a titularidade dos documentos. A decisão posterior autoriza a consulta por ID com aviso; não autoriza correção de dados ou abertura de documentos.

**Confirmado no levantamento original:** grade 1044110 passa `ID_PESSOA` para a fonte 240 do subformulário 500000503. O SQL declarado lê `vw_pessoas_documentos_processos` (plural), embora o nome na propriedade `FNT_TABELA` apareça no singular. A definição física da view lê `i9_sintese.dbo.PESSOAS_DOCUMENTOS_ANEXO`, em outra base da mesma instância; `DB_ID` e `OBJECT_ID` foram encontrados na cópia, sem consulta a registros naquela etapa ou garantia de acesso em outros ambientes. A view expõe `id_pessoa` como `int`, enquanto `PESSOAS.ID_PESSOA` é `bigint`.

O botão chama `Anexos_Download` (87) com GUID; o SQL dessa regra, na cópia examinada, referencia `PESSOAS_DOCUMENTOS_ANEXO` sem qualificar a base externa. A correspondência do download com a view externa não está estabelecida. O formulário também declara evento de remoção, apesar de usar uma view e propriedades visuais específicas; não presumir que exclusão funcione ou seja permitida. **Proposta:** consulta de metadados somente após confirmar a relação entre bases, permissões e acesso; tratar indisponibilidade explicitamente, sem download/exclusão nesta etapa.

## Logs Acessos APP

**Confirmado:** grade 1044115 filtra `SYS_LOGS_APP.CPF=CPF`; subformulário 500000518, fonte 251, apresenta data de acesso e motivo, em ordem decrescente, e seleciona `ID_LOGS` e CPF. A tabela física possui também `WHATSAPP`, não selecionado nessa fonte. O botão 1044121 chama a regra 665 para relatório por CPF. Não há prova de que o log seja completo ou de que cada motivo tenha significado uniforme.

**Proposta:** listagem paginada de data e motivo para usuários autorizados, sem inferir atividades ou dados extras. Logs são sensíveis e precisam de finalidade, retenção e autorização definidas.

## Localizar

**Confirmado:** no descritor do formulário pai, `AbaLocalizar=TRUE` e `FormularioLocalizar=0`; a fonte 36 declara campos de pesquisa incluindo CPF, nome, cidade e outros. As propriedades declaram opções de ordenação, importação e relatórios, mas não comprovam que estejam disponíveis ou autorizadas no uso real. O SINDATA já busca nome ou CPF e limita resultados; não reproduz todos os filtros ou as opções de importação/exportação do Maker.

**Proposta:** manter a pesquisa existente fora das abas por pessoa; avaliar filtros adicionais somente após confirmar necessidade, permissões e impacto sobre dados sensíveis.

## Permissões e limites transversais

- No evento **Ao Navegar** do formulário pai, a regra 679 chama a regra de permissão 487 com opções 32 (`consulta_cadastro_professor`), 34 (`permite_anonimizar`) e 2 (`excluir_professor`), além de rotinas relacionadas a bloqueio, anonimização e estados do formulário. A regra 1151 declara desabilitar grades de cultural, representação, dependentes, financeiro, documentos, anexos, processos e logs e ocultar a aba Dependentes; a 1153 declara reabilitar componentes e mostrar a aba. A 1217 declara desabilitar diversas ações em rotina de bloqueio. As condições, precedência e execução em cada estado não foram comprovadas; não presumir que se apliquem igualmente a Eventos e Convites.
- `USUARIO_PERMISSAO` possui campos como `visualiza_documento`, `download_documento` e `excluir_documento`, mas o vínculo completo de cada flag aos botões e subformulários destas abas não foi confirmado. Propriedades `Editavel=True`/`ChamaSubForm=True` e ícones de formulário não demonstram autorização efetiva.
- O SINDATA exige autenticação, mas a documentação atual registra que as consultas de pessoas ainda não aplicam integralmente as permissões SGS nem o filtro por ente/usuário. O acesso às novas abas deve ser definido e aplicado no backend, além de considerar bloqueio e anonimização. Os dados de dependentes, representação, finanças, documentos, logs, gênero e saúde exigem atenção especial.
- As relações lógicas acima derivam dos filtros e fontes Maker; não foram encontradas FKs declaradas no catálogo visível para as tabelas examinadas. Ausência de FK não prova ausência de relação e depende da visibilidade da conta. Os IDs e nomes de algumas regras divergem entre XML e catálogo, inclusive regras de anexos; não presumir como o runtime resolve essas referências.

## Pendências para aprovação

1. Resolvido para esta entrega: abas de consulta acessíveis a usuários com acesso a Pessoas, mantendo o bloqueio e a anonimização já aplicados. Permissões específicas do SGS e escopo por ente continuam pendentes de avaliação futura.
2. Validar acesso à base de processos, identidade de `ID_PESSOA` entre as bases, diferenças de tipos e funcionamento/segurança de visualização dos documentos.
3. Confirmar quais ações além de consulta serão desejadas no futuro e investigar suas regras e efeitos antes de implementá-las.
4. Comparar as telas reais do SGS com os metadados e testar casos vazios, ambíguos, múltiplos vínculos e permissões em ambiente isolado autorizado.

O levantamento original não modificou telas, regras nem banco; a implementação posterior está descrita no início deste documento.
