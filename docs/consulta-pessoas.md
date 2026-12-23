# Consulta de pessoas e filiações

O levantamento e a implementação da ficha cadastral estão em [ficha-cadastral-sgs.md](ficha-cadastral-sgs.md). O botão abre a ficha PDF e registra auditoria; a carteirinha existente é outro fluxo.

Implementação e validação: 21/12/2026. Acesse **Pessoas e Filiações** no menu ou `/pessoas`, após autenticação no SINDATA. Pesquise por pelo menos três caracteres de nome ou dígitos de CPF e selecione uma pessoa. A busca apresenta até 50 resultados e indica quando há mais. O detalhe mostra dados cadastrais e todos os vínculos existentes em `FILIADO`, inclusive desfiliados, sem limitar a um vínculo por pessoa. Não há edição.

Atualização da interface: após selecionar uma pessoa, o resumo permanece visível nas áreas de consulta, com foto, nome, CPF, situação, total de vínculos, modelo e acesso à carteirinha. O cadastro principal e cada vínculo ficam em áreas separadas; eventos/atuação e documentos têm subáreas. A pesquisa mantém os resultados recolhidos após a seleção e permite reabri-los para trocar de pessoa. As consultas e suas relações não foram alteradas nessa reorganização. O botão de carteirinha preserva tanto a prévia quanto a emissão oficial existentes; a emissão continua sendo uma operação de gravação sujeita às permissões e regras próprias, ao contrário das consultas.

O indicador em **Dados da pessoa** usa `FILIADO.ASSOCIADO` já retornado para todos os vínculos: qualquer `-1` resulta em **FILIADO**, seguindo a prioridade do painel; um ou mais vínculos todos com `0` resultam em **DESFILIADO**. Sem vínculos, ou sem vínculo ativo e com algum valor nulo ou desconhecido, exibe **SITUAÇÃO NÃO DETERMINADA**, evitando classificar dados incompletos como desfiliação. Esta última condição é mais conservadora que a consulta atual do painel, que aceita qualquer `0` desde que não exista `-1`. Não se infere situação pela data de desfiliação ou pela situação funcional. A regra de consolidação é do SINDATA; a equivalência geral com as regras SGS não foi estabelecida.

## Origem e comportamento

- `PESSOAS`: dados de identificação, documentos, contatos, endereço, banco, carteira, cadastro e registros LGPD descritos abaixo. Cadastros com `ANONIMIZAR` ou `BLOQ_DADOS` ativos são excluídos da busca e do detalhe como medida conservadora, sujeita à validação das regras do SGS.
- `FILIADO`: vínculo por CPF, com dados de filiação, trabalho, previdência e votação. Cada vínculo aparece inicialmente recolhido, com resumo de ente, matrícula, prédio, filiação, situação funcional e sindicalização; a seta abre os detalhes em grade adaptável. As descrições vêm de catálogos por `LEFT JOIN`, preservando vínculos sem cadastro correspondente. A identidade física é a chave composta documentada no dossiê SGS.
- A esfera usa a mesma convenção do dashboard: `SINDATA_CONFIG_PREDIO_ENTE_PUBLICO.ESTADUAL=1` indica estadual; demais casos são apresentados como municipal. Isso reflete configuração SINDATA, não uma classificação independente validada no SGS. A tabela precisa existir na base configurada.
- API: `POST /api/pessoas/buscar` com `{ "termo": "..." }`, `POST /api/pessoas/detalhar` e `POST /api/pessoas/foto` com `{ "cpf": "..." }`. São consultas autenticadas e parametrizadas; POST transporta os critérios no corpo para evitar CPF ou nome na URL. As respostas usam `Cache-Control: no-store`. Não registrar corpos de requisição, tokens, fotos ou dados retornados em logs.

## Foto da pessoa

O componente `MakerImage5` do formulário SGS `464570540` (arquivo `forms/cadastrodeprofessores/MakerImage5.xml`) declara `Campo=FOTO_IMG` e `Descricao=Foto`. A fonte do formulário seleciona `PESSOAS.FOTO_IMG` condicionada à flag de anonimização. No catálogo da cópia, `dbo.PESSOAS.FOTO_IMG` é `image` binária; as imagens presentes analisadas tinham assinatura JPEG. Há também `PESSOAS.FOTO`, do tipo texto, e uma tabela `PESSOAS_FOTO`, mas seu papel e precedência em relação ao cadastro não foram confirmados; não são usados como fallback.

A consulta principal retorna apenas `temFoto`, sem o binário. A rota autenticada de foto consulta `PESSOAS.FOTO_IMG` em modo de leitura, aplica os mesmos filtros de anonimização e bloqueio e entrega somente JPEG, PNG, GIF ou WebP reconhecidos, com `no-store` e `nosniff`. Se não existir imagem utilizável, o frontend apresenta um ícone neutro. A foto não é armazenada no navegador de forma persistente; o objeto temporário é liberado ao trocar de pessoa ou sair da tela. A limitação de permissões por usuário e ente descrita abaixo também se aplica à foto.

## Modelo Carteira

O componente `Modelo.xml` do formulário SGS de cadastro de professores (`464570540`) está vinculado a `PESSOAS.MODELO_CARTEIRA`: a lista declara **0 = Professor(a)** e **1 = Direção/Coordenação**. A coluna física é `int`, anulável, com default de banco `0`; o formulário também declara `ValorInicial=0`. A ação `BtnCarteira.actions.xml` passa `MODELO_CARTEIRA` como `pModelo` à regra `Professores - EmitirCarteira` (código 954). Esses descritores foram inspecionados, não executados.

O SINDATA retorna o valor real na consulta de pessoa e mostra a descrição abaixo da foto. Valor nulo aparece como “Não informado”, sem aplicar o default de inclusão; códigos diferentes de 0 e 1 aparecem explicitamente como não identificados. O botão **Carteirinha** abre uma prévia identificada como sem validade oficial, que pode ser impressa sem alterar o banco. A resposta está sujeita à mesma limitação de permissões SGS descrita abaixo.

A investigação posterior da impressão, seus modelos e gravações está em [carteirinha-sgs.md](carteirinha-sgs.md). A emissão do SGS tem efeitos de gravação mesmo sem atualizar a validade; a prévia não a substitui e não valida autorização de emissão ou filiação ativa.

## Relacionamentos da consulta de pessoa

Revisão em 21/12/2026, a partir do formulário de cadastro de professores `464570540`, fonte `36`, dos descritores em `forms/cadastrodeprofessores`, das ações e do catálogo da cópia SINTESE. O XML `SEXO.xml` declara `Campo=SEXO`, `CampoChave=GENERO`, `CampoLista=DESCRICAO` e o catálogo `GENERO`. Assim, `PESSOAS.SEXO` relaciona-se a `dbo.GENERO.GENERO` e a descrição é `GENERO.DESCRICAO`. A coluna do catálogo é chave primária única na cópia. A API mantém `sexo` e acrescenta `sexoDescricao` por `LEFT JOIN`: sem registro ou descrição utilizável, a tela conserva o código; nulo aparece como `—`. Não se atribui significado a códigos sem correspondência.

O componente `Cidade.xml` usa `PESSOAS.CIDADE` como chave **e** texto exibido, procurando `GLO_CIDADE.CIDADE` filtrada pela UF. `UF.xml` usa `PESSOAS.ESTADO` como chave em `GLO_UF.UF` e apresenta a própria sigla como texto. Por isso, os valores existentes já correspondem ao texto declarado para esses seletores; não se substitui a sigla pelo nome do estado nem se cria relação apenas pelo nome da cidade.

As ações de sexo chamam a regra `Pessoas - GeneroEspecificar` (registro 603), passando `SEXO` como `pGenero`. A regra foi inspecionada estaticamente e trata a exibição de um campo para especificação; não foi usada para deduzir descrições ou executada. O comportamento completo dessa regra em runtime não foi validado.

## Ampliação do cadastro de pessoas

Revisão em 21/12/2026: propriedades dos componentes do formulário `464570540` (`forms/cadastrodeprofessores`), seleção declarada na fonte Maker `36` de `FR_FONTEDADOS`, referências das regras de cadastro e catálogo físico da cópia SQL Server. A seleção e os scripts extraídos foram lidos como metadados, não executados. As consultas próprias do SINDATA são de leitura. As informações foram organizadas em seções responsivas, sem edição.

Os dados principais de identificação permanecem visíveis. **Dados pessoais, Documentos, Contato, Endereço, Informações Bancárias, Carteira e cadastro e Registros LGPD** são categorias independentes, inicialmente recolhidas. Cada categoria usa `details`/`summary`, como os vínculos, com operação nativa por teclado. Recolher as categorias apenas altera a apresentação: os dados já recebidos continuam presentes na resposta da API.

| Grupo | Campos físicos confirmados em `PESSOAS` e descrição |
|---|---|
| Identificação | `ID_PESSOA`, `PAI`, `MAE`, `NATURALIDADE`, `UFNATURALIDADE`, `NACIONALIDADE`, `ESPECIFICAR_GENERO`, `SANGUE_TP_RH`, `DAT_OBITO`; além dos campos já existentes. `ESTADOCIVIL` → `ESTADOCIVIL.CODIGO/DESCRICAO`; `RACA` → `RACA.CODIGO/DESCRICAO`; `GRAUINSTRUCAO` → `GRAU_INSTRUCAO.CODIGO/DESCRICAO`; `FUNCAO_SINDICATO` → `FUNCOES_SINDICATO.CODIGO/DESCRICAO`. |
| Documentos | `RG`, `RG_ORGAO`, `RG_UF`, `DATAEXPRG`, `TITULOELEITOR`. RG é texto livre, sem máscara única. |
| Contato e endereço | `CELULARII`, `ENDERECO`, `NUMERO`, `COMPLEMENTO`, `BAIRRO`, `CEP`, `CIDADE`, `ESTADO`, `ENVIA_CORRESPONDENCIA`, `ENVIA_WHATS`, além de e-mail e telefones já exibidos. O CEP é formatado apenas se completo. |
| Dados bancários | `BANCO` → `BANCOS.CODIGO/BANCO`, `AGENCIA`, `DGAGENCIA`, `CONTA`, `DGC`, `TIPOCONTA`, `TIPO_PAGAMENTO`. O seletor `Banco.xml` apresenta código e nome. `Tipo_conta.xml` declara Poupança/Corrente e `Tipo_pagamento.xml` declara `Deposito` como “Depósito Bancário” e `Cheque` como “Cheque”; valores desconhecidos continuam literais. Não se interpreta ou normaliza agência e conta. |
| Carteira e cadastro | `CIDADE_CARTEIRINHA`, `DATAEMISCARTEIRA`, `DATAVALCARTEIRA`, `CARTEIRA_IMPRESSA_POR`, `DATAINCLUSAO`, `INCLUIDO_POR`, `DATA_ALTERACAO`, `USUARIO_ALTERACAO`, `FILIACAO_WEB`. Datas e horas das colunas `datetime` mantêm a hora retornada pelo driver. |
| Registros LGPD | `AUTORIZA_LGPD`, `DATA_AUTORIZA_LGPD`, `REVOGA_LGPD`, `DATA_REVOGA_LGPD`, `DATA_ANONIMIZAR`, `REVOGA_ANONIMIZAR`, `DATA_REVOGA_ANONIMIZAR`, `DATA_BLOQ_DADOS`, `REVOGA_BLOQ_DADOS`, `DATA_REVOGA_BLOQ_DADOS`. Os checkboxes do SGS declaram true/false; os valores são apresentados sem concluir validade jurídica ou estado atual do consentimento. |

A fonte 36 declara a região da pessoa pela cidade e UF (`GLO_CIDADE.REGIAO` → `REGIAO.CODIGO/DESCRICAO`), distinta da região de cada filiação. Na cópia, a PK de cidade inclui também o código IBGE, portanto a combinação nome/UF não tem unicidade garantida; o SINDATA resolve região somente quando há exatamente uma cidade correspondente. O código de `FUNCOES_SINDICATO` também não possui unicidade garantida (a PK é a descrição), e sua descrição só é apresentada quando existe exatamente uma linha correspondente. Em caso ambíguo ou ausente, a aplicação não escolhe uma descrição arbitrária. Os demais catálogos citados têm chave única por código na cópia; códigos sem correspondência permanecem visíveis.

A regra `Professores - AcertaContaBancaria` (625) contém referências a campos bancários; há divergência já documentada entre IDs e nomes em chamadas do Maker. Não se executou nem se reproduziu sua normalização ou seus efeitos. Não se aplicam defaults de inclusão nem se presume titularidade, validade da conta ou outros significados. O formulário também possui imagem de conta `IMG_CONTABANC`; armazenamento foi identificado, mas formato, precedência em relação a `IMG_CONTABANC_VAR` e tratamento/autorização específicos não foram confirmados: imagem não é apresentada. Idade calculada do SGS, indicadores e datas de acesso/recuperação de credenciais não foram acrescentados; a API não seleciona nem expõe senhas ou hashes. Campos de ações e subformulários ainda requerem levantamento próprio e não foram considerados equivalentes a campos diretos desta consulta.

## Mapeamento dos campos do SGS

Conferência em 21/12/2026: catálogo físico do SQL Server e propriedades `Campo`, `Descricao`, `SQL`, `CampoChave` e `CampoLista` dos arquivos XML do formulário Maker `464570544`, fonte de dados `40` (`vinculoempregaticiograde` em `C:\mmveb\Tomcat9\webapps\sintese\src\wfr\com\systems\system_sif\forms`). As informações abaixo descrevem o vínculo declarado no SGS, sem afirmar que suas regras tenham sido executadas em runtime. Todos os campos físicos listados estão em `dbo.FILIADO`, salvo indicação contrária.

| Exibição | Coluna e catálogo de descrição |
|---|---|
| Filiado; situação funcional; status; período de afastamento | `ASSOCIADO`; `SITUACAO` → `SITUACAO_FILIADO.CODIGO/DESCRICAO`; `STATUS` → `STATUS_FILIADO.CODIGO/DESCRICAO`; `PERIODO_AFASTAMENTO` |
| Matrícula; ente; prédio; ente cedido; região | `MATRICULA`; `CODIGO_EMPRESA` → `EMPRESA`; `CODIGO_PREDIO` → `PREDIO` pela chave empresa/prédio; `CODIGO_EMPRESA_CEDIDO` → `EMPRESA`; `REGIAO` → `REGIAO` |
| Aposentadoria; autorização, data, número e espécie INSS | `DATA_APOSENTADORIA`, `DESCONTAR_INSS`, `DATA_DESCONTO_INSS`, `NUMERO_BENEFICIO_INSS`, `CODIGO_ESPECIE_INSS` → `CAD_ESPECIE_INSS` |
| Última votação; sindicalização; urna; admissão; filiado por | `DATAULTVOTACAO`, `DATASINDICALIZACAO`, `URNA`, `DATAADMISSAO`, `USUARIO` |
| Função; cargo; formação; regime; lotação | `FUNCAO` → `FUNCOES`; `CARGO` → `CARGO`; `PROFISSAO` → `PROFISSAO`; `VINCULO` → `VINCULO_EMPREGATICIO`; `LOTACAO` → `LOTACAO` |
| Classe; nível; carga horária | `CLASSESALARIAL` → `CLASSE`; `NIVELSALARIAL` → `NIVEL`; `CARGAHORARIA` |
| Desfiliação; motivo de afastamento; protocolo | `DATADESFILIACAO`, `MOTIVODESFILIACAO`, `PROTOCOLO` |
| Contrato encerrado; motivo de não contribuição; troca | `CONTRATO_ENCERRADO`; `ID_MOTIVO_NAO_CONTRIBUICAO` → `MOTIVONAOCONTRIBUICAOSINDICAL`; `ALTFILIACAO` |

Os códigos são mostrados com a descrição quando encontrada; quando não há correspondência, mantém-se o código. Nulos são apresentados como `—` e não como negativos ou confirmações. Os catálogos citados tinham chaves únicas para as colunas de ligação na cópia consultada.

Nos catálogos de vínculos, as relações usam `CODIGO` e `DESCRICAO`, exceto motivo de não contribuição, que usa `ID` e `DESCRICAO`, e prédio, cuja chave também inclui `CODIGO_EMPRESA`. A fonte 40 usa `dbo.SCHEnte` e `dbo.SCHPredio` para os nomes de ente e prédio; as definições dessas funções confirmam os mesmos catálogos e a chave composta de prédio. O seletor de situação limita as opções a `ATIVO=1`; a consulta mantém a descrição histórica também para valores inativos. A urna, carga horária, usuário e motivo de afastamento são componentes diretos no formulário examinado; não foi confirmada relação de descrição para eles.

### Ressalvas e significado não confirmado

- **Tempo de filiação:** a fonte 40 declara `dbo.idadeextenso(DATASINDICALIZACAO, GETDATE())` quando `DATADESFILIACAO` é nula; caso contrário, calcula a função com a data atual nos dois argumentos. O backend reproduz esse cálculo do SGS e o identifica na tela. A função consultada substitui data inicial nula pela data atual; portanto `0 dia` também pode aparecer em vínculo desfiliado ou sem data inicial. Não é um histórico completo nem cálculo independente de tempo total.
- **Motivo de afastamento:** o componente do SGS com esse rótulo está associado a `MOTIVODESFILIACAO`, enquanto há também uma coluna física diferente `MOTIVOAFASTAMENTO`. Exibe-se a primeira, tal como no componente; a diferença de significado requer confirmação do responsável pelo SGS.
- **Autorizar INSS e houve troca:** os componentes apontam para `DESCONTAR_INSS` e `ALTFILIACAO`, respectivamente. São exibidos os valores armazenados, sem interpretar como sim/não ou deduzir o tipo da troca. Os descritores apresentam pares `1/0` e `S/N`, mas sua semântica operacional e o histórico completo não foram validados em runtime.
- **Filiado por:** o componente usa `USUARIO`; não foi confirmado se esse campo identifica sempre o responsável pela operação original de filiação. **Formação acadêmica/profissional** usa o catálogo `PROFISSAO`; não é prova de diploma ou formação validada.
- Não faltou coluna para os rótulos solicitados. Permanecem não determinados a semântica das flags e exceções acima, a regra completa de troca e o comportamento efetivo do SGS em runtime. A classificação estadual/municipal continua sendo a convenção do SINDATA documentada anteriormente.

## Limitação de acesso

As rotas exigem JWT, mas **ainda não aplicam as permissões SGS de consulta nem o filtro de ente/usuário**. Assim, qualquer usuário autenticado no SINDATA pode consultar os registros disponíveis e seus vínculos. A semântica dessas permissões ainda não foi esclarecida; não considerar esta funcionalidade pronta para produção ou acesso amplo antes de definir e validar autorização por usuário, registro e ente, inclusive o tratamento de anonimização e bloqueio. Consulte [dossiê SGS](sgs-dossie-engenharia-reversa.md).

## Verificação realizada

Foram verificadas as tipagens backend/frontend e as rotas com Fastify `inject` e a cópia local SQL Server, sem gravar na base. Os casos incluíram 401 sem token, validação de entrada, cadastro inexistente, busca e detalhe de pessoa com mais de um vínculo estadual e municipal, comparação de totais e classificação com a base, pessoa sem vínculo e exclusão de cadastro marcado como bloqueado/anonimizado. Também foi conferida a resposta `no-store`. O token de teste foi gerado localmente para a aplicação de teste; não substitui teste de login ou validação de permissões reais. A interação visual autenticada no navegador ainda precisa de validação com conta autorizada.

Na ampliação dos campos, foram comparados os valores retornados com consulta direta de leitura para uma pessoa com múltiplos vínculos, conferindo quantidade e colunas selecionadas. A rota sem token retornou 401; uma chamada à API de rede em execução, com token temporário de teste, também confirmou quantidade e presença dos novos campos. Testes de renderização estática cobriram dois vínculos, valores desconhecidos/nulos e ausência de vínculos. Passaram as verificações TypeScript e o build Vite. O navegador automatizado estava indisponível: layouts em dispositivos, interação com painéis e teste autenticado no navegador continuam pendentes.

Na inclusão da foto, a rota foi testada com registros com e sem imagem, cadastro protegido, CPF inválido e ausência de token, sem expor imagens ou identificadores; foram conferidos tipo JPEG, tamanho e `no-store`. Os testes de renderização verificaram vínculos inicialmente recolhidos. A renderização visual da foto e a abertura dos painéis por teclado/toque ainda precisam de teste em navegador.

Na inclusão de Modelo Carteira, a rota autenticada foi comparada com registros da cópia local para os códigos 0 e 1. Testes unitários verificaram ambos, nulo e código não identificado; TypeScript foi verificado no frontend e backend. A conferência visual do novo campo em navegador ainda depende de ambiente interativo disponível.

Na revisão de relacionamentos, a API de teste foi comparada à cópia local para uma pessoa com múltiplos vínculos: código e descrição de sexo e quantidade de vínculos coincidiram; sem token retornou 401. A chave única de `GENERO` foi conferida no catálogo físico. Na população consultável examinada não havia sexo preenchido sem correspondência; o fallback para código ausente e descrição vazia foi validado por teste unitário, não com um registro órfão real. Também passaram testes de renderização dos vínculos, TypeScript e build Vite. Não foi possível fazer teste visual ou interativo em navegador, pois o acesso automatizado estava indisponível. A validação com conta autorizada, em computador, tablet e celular, continua pendente.

Na ampliação do cadastro, testes da API compararam endereço, banco, agência, conta, estado civil e descrições com a cópia; conferiram também múltiplos vínculos, 401 sem token, 404 para cadastro protegido, `no-store`, código de banco sem correspondência e ausência de campos de senha/hash na resposta. Testes estáticos cobriram seções, formatação de CEP e fallback de códigos; TypeScript e build Vite passaram. O navegador automatizado permaneceu indisponível: falta validar visualmente, por teclado e em computador, tablet e celular, com conta autorizada. A limitação de autorização abaixo também se aplica aos dados bancários e demais campos adicionados.
