# Interface e padrões de formatação

Atualizado em 21/12/2026.

Atualização de 22/12/2026: Pessoas e Filiações organiza o detalhe em abas de consulta, com seleção por teclado e tabelas paginadas com rolagem horizontal focável. Os detalhes e limitações das fontes estão em [SGS: abas do Cadastro de Professores](sgs-cadastro-professores-abas.md). A verificação visual responsiva e a navegação interativa real dessas novas abas permanecem pendentes.

Em 23/12/2026, Documentos de processos passou a exibir metadados e avisos textuais de divergência ou impossibilidade de verificar o CPF, mantendo a tabela responsiva da seção. O aviso foi verificado por renderização automatizada; a conferência visual e interativa em diferentes telas permanece pendente.

A mensagem de processos distingue ausência de cadastro pelo identificador, CPF não informado e formato não comparável; falhas são exibidas como erro, e a falta conjunta de cadastro e documentos recebe uma mensagem única. A ausência em uma página posterior não é descrita como ausência de documentos em todas as páginas.

Na reorganização posterior de Pessoas e Filiações, a pessoa selecionada permanece identificada em um resumo com a ação Carteirinha. A navegação agrupa cadastro, filiações, dependentes, eventos e atuação, documentos, financeiro e acessos; os grupos com várias fontes oferecem subáreas. Em telas menores a navegação rola horizontalmente e informa essa possibilidade. O cadastro e os vínculos mantêm seus painéis recolhíveis, sem novos comandos de edição.

O resumo também oferece Ficha cadastral, com PDF em diálogo e link para o leitor do dispositivo. O diálogo informa quando a ficha está mascarada; geração e registro de auditoria ocorrem no backend, conforme [documentação da ficha](ficha-cadastral-sgs.md).

## Regra permanente de responsividade e teclado

Todas as telas e funcionalidades atuais e futuras devem funcionar bem em computadores, tablets e smartphones. Navegação, formulários, tabelas e botões precisam adaptar-se ao espaço disponível e continuar simples, legíveis e utilizáveis. Toda ação deve ser possível por teclado, com foco visível e sem depender exclusivamente de toque, mouse, hover ou arraste. Este é um requisito para alterações futuras, não uma declaração de que as telas atuais já o cumprem; consulte a [revisão e o plano de validação](revisao-responsividade-acessibilidade.md).

## Navegação

O cabeçalho ocupa toda a largura e concentra a marca. O menu lateral começa abaixo dele e termina com espaço visível acima da borda inferior, com cantos direitos arredondados, rolagem interna, faixa de navegação com borda inferior diagonal contínua e modos expandido e recolhido no desktop. No modo recolhido, selecionar um grupo expande o menu e abre seu submenu. Em telas menores, o botão superior abre uma gaveta com rolagem abaixo do cabeçalho; selecionar uma página fecha a gaveta. A rota atual destaca a opção ou o grupo correspondente. Relatórios contém o gerador e os modelos salvos; Configurações contém Ente Público Estadual. As opções ainda sem página permanecem visíveis e desabilitadas. As rotas e abas existentes foram mantidas.

A gaveta móvel e os diálogos usam `useFocusTrap`: ao abrir, levam o foco para dentro; Tab/Shift+Tab permanecem na região; Escape fecha quando permitido; ao fechar, o foco retorna ao elemento anterior, se ainda existir. As tabelas roláveis e a barra de abas têm regiões focáveis. No gerador, seletores alternativos permitem escolher campos e criar ligações sem arraste. A validação interativa dessas alterações continua pendente, conforme a revisão de responsividade.

## Máscaras de apresentação

`frontend/src/utils/formatters.ts` centraliza apresentação de CPF (`000.000.000-00`), CNPJ numérico ou alfanumérico (`00.000.000/0000-00`), CEP (`00000-000`) e telefone brasileiro com DDD de 10 ou 11 dígitos. A formatação é apenas visual e não valida os dígitos verificadores. Valores incompletos, já ocultados, internacionais ou fora do formato reconhecido permanecem como recebidos, sem truncamento. RG continua em texto livre: há variações de formato entre emissores.

Nas telas existentes, a apresentação de CPF é aplicada na consulta de pessoas e nas tabelas de detalhes/inconsistências do dashboard; telefones são formatados na consulta de pessoas quando reconhecidos. As buscas mistas de nome ou CPF formatam um CPF completo ao sair do campo e preservam nomes e entradas parciais; a busca do dashboard remove a pontuação de CPF completo ao consultar a API. A busca de pessoas já normaliza CPF no backend. Filtros genéricos do gerador de relatórios continuam com valores literais: alterar sua representação sem conhecer o formato armazenado afetaria a semântica das consultas. A máscara de privacidade dos relatórios é distinta da formatação visual e foi preservada.

Para novos campos específicos, use `MaskedInput` em `frontend/src/components/MaskedInput.tsx` com `mask="cpf"`, `"cnpj"`, `"cep"` ou `"telefone"`. O componente mantém entrada e edição livres e formata um valor completo ao perder foco; o consumidor controla como validar ou normalizar o valor antes de enviar à API, conforme o contrato do campo. Não usar em campos mistos ou RG. Mantenha as funções de formatação e seus testes em `frontend/tests/formatters.test.ts` atualizados quando surgirem novos formatos.

## Verificação

Em Pessoas e Filiações, sexo e os catálogos dos vínculos mostram código e descrição quando disponível; sem descrição, preservam o código. Os campos continuam na grade adaptável existente. A mudança de texto não recebeu validação visual ou por teclado em navegador; veja `consulta-pessoas.md`.

O cadastro de pessoa agora reúne identificação, documentos, endereço e contato, dados bancários, carteira e registros LGPD em seções com grade adaptável. CEP completo usa formatação visual; RG permanece livre. É necessária validação visual, por teclado e com valores longos nas três faixas de tela; detalhes e limitações em `consulta-pessoas.md`.

Dados pessoais, documentos, contato, endereço, informações bancárias, carteira e registros LGPD ficam em categorias independentes, inicialmente fechadas e expansíveis por `details`/`summary`, seguindo o padrão dos vínculos. A identificação principal permanece visível. A validação visual e por teclado permanece pendente quando o navegador automatizado estiver indisponível.

O botão Carteirinha abre um diálogo responsivo com prévia sem validade, foco retido e fechamento por Escape, usando os fundos do modelo SGS; a impressão contém apenas a prévia marcada. A validação visual e interativa do diálogo e da impressão permanece pendente; veja `carteirinha-sgs.md`.

Configurações → Modelos de Carteirinha mostra frente e verso por categoria em grade adaptável e oferece seletores nativos de arquivo para visualização local. A gravação não foi implementada; a seleção, o descarte e a navegação por teclado ainda precisam de verificação interativa. Veja `sindicato-modelos-carteirinha.md`.

O configurador de modelos usa fundo do SGS ou seleção local, controles de modelo e lado, arraste, setas do teclado e entradas numéricas de posição e tamanho. Ele usa dados fictícios e permite salvar o layout de cada lado no servidor; a imagem selecionada continua temporária. A conferência visual, de toque e teclado em computador, tablet e celular permanece pendente.

Os componentes de texto oferecem seletor de alinhamento horizontal; foto e QR Code não o apresentam. O mesmo alinhamento é aplicado à prévia e à sua impressão. A interação por teclado e a apresentação visual ainda precisam ser testadas em navegador.

Na carteirinha, os componentes de emissão e validade exibem apenas as datas; os controles continuam identificando cada campo. A renderização estática foi verificada, mas a conferência visual e a impressão física permanecem pendentes.

Ao imprimir uma prévia, o layout salvo é consultado novamente antes de abrir a impressão. As três abas oferecem prévia ilustrativa imprimível, com dados fictícios e sem validade. A verificação visual, interativa e física continua pendente.

A identificação de prévia sem validade fica abaixo de cada lado da carteirinha, fora da área dos campos, na tela e no estilo de impressão. A conferência visual e a impressão física continuam pendentes pela indisponibilidade do navegador automatizado.

O diálogo da pessoa inclui um alerta de emissão com os botões Sim e Não para atualizar ou manter a validade, fechamento e cancelamento. Após resposta bem-sucedida, apresenta link para abrir o PDF. O diálogo de prévia ilustrativa dos modelos não apresenta emissão. A interação por teclado, o retorno de foco e a visualização em computador, tablet e celular ainda precisam ser verificados em navegador.

Na correção de rota, o alerta foi testado em Edge no computador e celular com respostas de API simuladas: Sim e Não enviaram as escolhas correspondentes; Cancelar e Escape não fizeram requisição e limparam erro anterior. A aparência foi conferida nessas duas larguras. A emissão real e o tablet ainda precisam de validação com dados autorizados.

Dados da pessoa apresenta indicador textual de filiação, em verde, vermelho ou cinza para situação indeterminada. O cabeçalho permite quebra em telas estreitas e a informação não depende apenas de cor. A conferência visual e interativa continua pendente.

Os três modelos ficam em abas individuais; as prévias compactas da frente e do verso ficam juntas, com controles próximos, e empilham conforme a largura disponível. A navegação entre abas aceita setas, Home e End. A conferência visual e interativa desse arranjo continua pendente.

A aba selecionada do configurador de carteirinhas usa fundo escuro, texto branco e ícone de confirmação. O painel tem espaçamentos e prévias menores, preservando áreas de toque dos controles; a verificação visual e por teclado continua pendente.

Na tela de modelos, a frente e o verso são exibidos uma vez no configurador; os seletores de imagem permanecem na área de fundos, sem duplicar as prévias. A conferência visual e interativa permanece pendente.

No configurador de carteirinhas, componentes visíveis têm fundo branco e limites tracejados escuros; o selecionado recebe fundo azul-claro e borda azul contínua mais espessa. O estilo é restrito à configuração; a verificação visual, por toque e por teclado continua pendente.

Foram executados TypeScript sem emissão, build Vite em diretório temporário e testes de formatadores para valores completos, incompletos, ocultados, internacionais e buscas mistas. Os módulos são servidos pelo Vite local. A automação de navegador estava indisponível neste ambiente; ainda é necessária a conferência visual e por teclado nos modos desktop, recolhido e móvel, com conta autorizada.
