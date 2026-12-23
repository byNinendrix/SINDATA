# Responsividade e navegação por teclado

## Abas de Pessoas e Filiações — 22/12/2026

Atualização de 23/12/2026: a aba de processos usa a mesma tabela paginada e apresenta avisos textuais com `role=status` quando o CPF diverge ou não pode ser verificado. O teste automatizado verifica a renderização desses avisos. A validação visual, em telas reais, por teclado e leitor de tela não pôde ser realizada porque o acesso ao navegador permaneceu indisponível.

As mensagens agora separam cadastro ausente, CPF não informado e formato não comparável; o estado sem cadastro e sem documentos evita mensagens duplicadas. Testes de renderização cobrem os estados e a mensagem de página vazia, e a navegação permite voltar da página vazia. Navegador, toque e leitor de tela continuaram indisponíveis para verificação interativa.

Na reorganização posterior, foi usado Microsoft Edge automatizado com `playwright-core` em diretório temporário e respostas de API fictícias. Foram exercitados os tamanhos 1440×900, 768×1024 e 375×812: pesquisa e troca de pessoa, zero/um/dois vínculos, estado de filiação, abertura de vínculo, setas entre áreas, processos com aviso, paginação, vazio, 403, fonte indisponível e abertura/fechamento da carteirinha. Foi verificada a ausência de rolagem horizontal da página nesses tamanhos; a navegação de áreas e as tabelas podem rolar internamente. Capturas de computador e celular foram inspecionadas. Não houve emissão, uso de dados reais, teste com leitor de tela ou dispositivo físico; continuam pendentes a validação desses cenários e a conferência com API/autenticação reais em ambiente autorizado.

O diálogo da ficha cadastral foi validado nos mesmos três tamanhos com PDF e respostas fictícios: abertura por teclado, aviso de mascaramento, visualização embutida, alternativa de abrir o PDF e retorno de foco após fechar. As capturas foram inspecionadas em Edge; leitores de tela, impressão física e dispositivos reais seguem pendentes.

As abas de consulta usam `tablist`, `tab` e `tabpanel`, estado selecionado, foco visível e setas/Home/End. Botões se acomodam em múltiplas linhas; tabelas largas possuem região de rolagem horizontal focável e paginação com botões. A lógica de navegação foi exercitada por teste automatizado e o frontend foi compilado. O navegador e as aplicações nativas não estavam disponíveis para esta sessão: inspeção visual em computador, tablet e celular, zoom, toque, navegação interativa por teclado e leitores de tela permanecem pendentes. Essas características de código não comprovam usabilidade em dispositivos reais.

Revisão inicial em 21/12/2026. Escopo: inspeção estática dos componentes e estilos das telas implementadas. O acesso à automação do navegador e às aplicações nativas estava indisponível nesta sessão; **não foi possível testar o resultado visual, redimensionamento, toque, fluxo real de Tab ou leitores de tela**. Nenhuma consulta ou alteração de banco foi necessária. Os itens abaixo são evidências de código ou riscos a verificar, não certificação de acessibilidade.

## Atualização de implementação — 21/12/2026

Os achados abaixo foram mantidos como histórico. Foram implementadas correções no código para os itens identificados: controle compartilhado de foco, Tab/Shift+Tab, Escape e retorno de foco no menu móvel e nos modais de dashboard, configurações e relatório; limite de altura e rolagem dos modais; regiões de tabela e abas alcançáveis por teclado; filtros de relatório com mais pontos de quebra; nomes acessíveis para busca, senha e zoom; e foco visível nos controles. A gaveta móvel fecha ao mudar para a largura do menu desktop.

Na ampliação da consulta de pessoas, a antiga tabela larga de filiações foi substituída por painéis recolhíveis com campos em grades adaptáveis. A verificação visual e por teclado dessa apresentação em dispositivos continua pendente; as referências à tabela de 1100 px abaixo são históricas.

O gerador agora oferece seleção de campos e criação de ligações por seletores, além do arraste. Os botões de conexão também aceitam seleção por teclado, e o cabeçalho dos nós pode ser movimentado pelas setas. A altura do canvas foi adaptada à janela e o foco em elementos fora da área visível desloca o modelo. As ligações usam o mesmo fluxo e as validações anteriores; a existência da alternativa não garante que toda combinação de relações seja executável no backend.

**Validação desta alteração:** TypeScript, build Vite em diretório temporário e testes automatizados de funções e renderização estática. O navegador e o acesso a aplicativos nativos permaneceram indisponíveis. Assim, não se afirma que os fluxos foram testados visualmente ou com teclado real, toque, leitor de tela ou nas larguras especificadas; essas verificações continuam pendentes. As tabelas continuam com rolagem horizontal quando necessário, inclusive a de filiações, e precisam de validação de usabilidade em dispositivos reais. Não houve alteração no banco de dados.

## Requisito permanente

Todas as telas e funcionalidades atuais e futuras devem ser responsivas e funcionar bem em computadores, tablets e smartphones. A navegação, os formulários, as tabelas e os botões devem adaptar-se ao espaço, mantendo conteúdo legível, ações alcançáveis e uso simples e intuitivo. Nenhuma tarefa deve depender apenas de mouse, hover, arraste ou toque. A navegação por teclado deve ter foco visível, ordem lógica e ativação por teclas convencionais.

Em cada mudança de interface:

1. Validar ao menos smartphone estreito e largo (ex.: 320 e 390 px), tablet (ex.: 768 px), desktop (ex.: 1280 px), orientação paisagem e altura reduzida. Conferir também zoom do navegador a 200% e conteúdo longo ou vazio. Os valores são pontos de teste, não limites exclusivos de suporte.
2. Conferir menus e submenus, campos, mensagens, botões e tabelas sem cortes ou rolagem horizontal da página inteira. Quando uma tabela precisar de rolagem horizontal, oferecer região perceptível, alcançável por teclado e preservar cabeçalhos/contexto; considerar cartões no celular.
3. Percorrer os fluxos com Tab e Shift+Tab, Enter e Espaço; verificar ordem, indicação de foco, nomes acessíveis e alternativa a gestos. Verificar diálogos: foco inicial, contenção dentro do diálogo, Escape quando cabível e retorno ao controle de origem; o conteúdo de fundo não deve receber foco enquanto bloqueado.
4. Verificar toque e alvos confortáveis, sem depender apenas de hover; testar telas com muitos itens, erros, carregamento e estados vazios. Confirmar visualmente e com leitor de tela quando disponível.
5. Documentar dispositivos/tamanhos, fluxos e resultados reais, bem como limitações. Atualizar esta revisão ao corrigir pendências; não marcar como testado apenas pela presença de classes responsivas.

## Achados e ajustes necessários

### Alta prioridade — bloqueios de teclado e alcance

1. **Gerador de relatórios:** a criação visual de ligações usa `onPointerDown` no botão de conexão e o movimento da tabela usa ponteiro; não há ação de teclado equivalente no componente. O `ManualRelationsBuilder` existe, mas não está conectado à página do gerador. Disponibilizar alternativa por seletores ou fluxo de teclado para escolher origem/destino e confirmar ligação; permitir também reposicionar ou operar o modelo sem arraste. Evidências: `frontend/src/modules/relatorios/components/ReportTableNode.tsx` (cabeçalho e botão de ligação), `ReportCanvas.tsx` (início de arrastes) e `ReportBuilderPage.tsx` (montagem efetiva). Confirmar em execução quais relações podem ser criadas e preservar regras de validação existentes.
2. **Diálogos do dashboard, configurações e salvar relatório:** não foram encontrados papel/identificação de diálogo, gerenciamento de foco inicial, contenção e retorno de foco nesses componentes. O dashboard trata `Escape`; nas implementações de configurações e salvar relatório inspecionadas não foi encontrado tratamento equivalente. Implementar comportamento consistente e verificar com teclado e leitor de tela. Fontes: `DashboardPage.tsx` (modais e handler de Escape), `ConfiguracoesPage.tsx` e `SaveReportModal.tsx`.
3. **Menu móvel:** há botão de abrir/fechar e remoção do menu fechado da árvore, mas não há gerenciamento explícito de foco, Escape nem contenção enquanto a gaveta está aberta. Ajustar o fluxo de foco e verificar interação com a página de fundo. Fontes: `frontend/src/components/layout/Sidebar.tsx` e `Topbar.tsx`.

### Média prioridade — adaptação e clareza

4. **Pessoas e filiações:** a tabela de vínculos tem largura mínima de 1100 px e `overflow-x-auto`. Em telas estreitas exige rolagem horizontal; verificar se todos os campos e cabeçalhos são localizáveis e se a região pode receber foco e rolar por teclado. Avaliar cartões ou colunas prioritárias no celular. Fonte: `frontend/src/modules/pessoas/PessoasPage.tsx`.
5. **Gerador visual:** o canvas tem altura fixa de 720 px, `overflow-hidden` e nós com largura fixa de 320 px. Em smartphone e em paisagem de pouca altura há risco de conteúdo fora da área visível e de interação difícil; testar zoom, centralização, gestos e acesso a todos os nós. A grade principal passa de uma para três colunas apenas em `xl`, o que é adaptação declarada, não prova de usabilidade. Fontes: `ReportCanvas.tsx`, `ReportTableNode.tsx` e `ReportBuilderPage.tsx`.
6. **Modal de salvar e modais do dashboard:** painéis centrais sem limite explícito de altura/rolagem no contêiner externo podem ultrapassar a área disponível em telas baixas ou com zoom; limitar altura e permitir rolagem interna, mantendo título e ações acessíveis. O modal de configurações limita a altura da tabela, mas sua área total também deve ser testada. Fontes: `SaveReportModal.tsx`, `DashboardPage.tsx` e `ConfiguracoesPage.tsx`.
7. **Formulários do relatório:** `ReportFiltersPanel.tsx` usa sete colunas a partir de `md`; verificar se campos e operadores continuam legíveis no tablet e sob zoom. O seletor de período em `FilterBuilder.tsx` mantém duas colunas mesmo em telas estreitas. Ajustar pontos de quebra conforme o teste real.
8. **Barra superior e abas:** `Topbar.tsx` usa altura fixa e mantém título e botão de saída na mesma linha; verificar quebra e sobreposição em largura mínima e textos ampliados. `AppTabsBar.tsx` oferece rolagem horizontal, mas deve ser testada por teclado e com várias abas, inclusive foco na aba ativa.
9. **Alvos e nomes acessíveis:** botões de zoom no `ReportCanvas.tsx` exibem somente ícones sem nome textual explícito; adicionar rótulos acessíveis. O botão de mostrar senha em `LoginPage.tsx` também não possui nome acessível explícito. Há botões pequenos no canvas (por exemplo 24×24 px); aumentar área acionável e testar toque/foco. Busca de modelos em `SavedReportsPage.tsx` usa placeholder sem texto de rótulo visível; adicionar nome acessível permanente.

### Conferência por tela

| Tela | Evidência existente | Pendente |
|---|---|---|
| Login | Layout muda para coluna única fora de `lg`; campos têm rótulos. | Verificar teclado, foco, nome do botão de senha e tela pequena/zoom. |
| Dashboard e consignações | Cards e filtros têm grades responsivas; várias tabelas têm contêiner rolável; dashboard fecha seus modais com Escape. | Validar rolagem por teclado, leitura das tabelas e modais acessíveis em tela baixa. |
| Pessoas e filiações | Busca empilha no celular; dados usam grade adaptável; tabela rola horizontalmente. | Verificar acesso a todas as colunas, foco e estados de resultado em celular. |
| Configurações | Filtros e ações em lote se reorganizam; tabelas têm rolagem. | Corrigir e testar gestão de foco/Escape do modal e alcance de toda a manutenção em tela baixa. |
| Gerador de relatórios | Seções empilham antes de `xl`; filtros e ações têm alguns pontos de quebra. | Alternativa de teclado ao canvas, layout para toque, rótulos e modal de salvar. |
| Modelos salvos | Filtros e cartões possuem grades adaptáveis. | Testar conteúdo longo, busca com nome acessível, ações e foco em todas as larguras. |
| Navegação e abas | Botões semânticos, foco visível no menu lateral, indicação da rota ativa e rolagem de abas. | Testar abertura/recolhimento com teclado, foco da gaveta móvel, Escape e rolagem das abas. |

## Limites da revisão

Na revisão posterior dos relacionamentos, o campo sexo passou a apresentar código e descrição na grade existente. Continua pendente conferir textos longos e a navegação da tela em computador, tablet e celular, inclusive por teclado, com conta autorizada.

Uma ampliação posterior acrescentou seções de documentos, endereço, dados bancários e registros cadastrais; as grades usam uma coluna em telas pequenas e mais colunas conforme a largura. A avaliação visual e interativa dessas seções nas três faixas de tela continua pendente, pois o navegador automatizado estava indisponível.

Posteriormente, os dados de pessoa foram organizados em categorias independentes, inicialmente recolhidas, com controle nativo `details`/`summary` e a mesma apresentação dos vínculos; a identificação principal permanece visível. A estrutura e o estado inicial foram verificados por renderização estática; continuam necessários testes reais de expansão por toque e teclado e da grade nas três faixas de tela.

A prévia de carteirinha foi acrescentada em diálogo rolável, com rótulo, Escape, retorno e contenção de foco, controles acessíveis e lados que se adaptam à largura. Falta testar a interação real por teclado e toque, zoom, impressão e aparência nas três faixas de tela; ver `carteirinha-sgs.md`.

A tela de modelos de carteirinha usa seções e seletores de arquivo nativos com rótulos, foco visível e grade que passa de uma a duas colunas. Falta validar seleção e descarte, foco e leitura dos estados de erro em computador, tablet e celular; ver `sindicato-modelos-carteirinha.md`.

O configurador acrescenta uma prévia proporcional, seleção de componente, arraste por ponteiro e toque, deslocamento com setas e edição numérica como alternativa sem arraste. As áreas se reorganizam conforme a largura. A estrutura e a matemática foram testadas, mas teclado, foco, toque, arraste e visual em dispositivos reais ainda precisam ser verificados.

Após a reorganização, frente e verso compactos são mostrados simultaneamente, com seleção explícita do modelo e lado em edição. A renderização estática dos dois lados foi testada; seleção, foco, movimento e layout responsivo continuam pendentes de teste no navegador.

Os modelos foram separados em abas com indicação de seleção e navegação por setas, Home e End. A estrutura e a lógica de navegação foram testadas; falta validar foco, troca de abas e preservação dos ajustes em interação real no navegador.

O destaque da aba ativa e os espaçamentos do configurador de carteirinhas foram ajustados; o contraste calculado do texto da aba ativa é 17,85:1. A apresentação, o foco e a facilidade de manipulação das prévias menores seguem pendentes de teste interativo nas três faixas de tela.

As prévias duplicadas foram removidas da área de seleção de fundos, mantendo uma exibição por lado no configurador e os controles de arquivo. A revisão visual e a seleção por teclado ou toque ainda precisam de teste em navegador.

Os limites dos componentes do configurador foram novamente reforçados, com fundo claro e borda azul contínua mais espessa no componente selecionado e fundo branco com borda tracejada escura nos demais. Testes de renderização cobriram os componentes visíveis nos dois lados dos três modelos; TypeScript e build passaram. A referência visual não estava disponível e a automação de navegador estava indisponível: testes visuais e interativos em diferentes telas permanecem pendentes.

O salvamento do layout adiciona botão e mensagens de sucesso ou erro ao configurador. A API e a renderização foram testadas; falta testar foco, avisos, salvamento e recarga por teclado ou toque em navegador.

O seletor nativo de alinhamento foi acrescentado para campos de texto. Sua renderização e o fallback de layouts antigos foram testados; foco, seleção por teclado/toque e impressão continuam pendentes de teste visual e interativo.

Os textos de identificação foram retirados de dentro dos componentes de data da carteirinha, mantendo os rótulos dos controles. Os testes de renderização passaram; continua pendente conferir a leitura visual e a impressão em navegador.

A impressão da prévia consulta novamente a configuração salva antes de iniciar, e as três abas oferecem prévias ilustrativas imprimíveis com dados fictícios. A apresentação em computador, tablet e celular, a interação dos botões, o foco, o erro de carregamento e a impressão física ainda precisam ser testados no navegador.

A identificação sem validade foi deslocada para fora de cada lado da prévia, preservando-a no estilo de impressão. A renderização estrutural foi testada; a aparência real e a quebra de página em computador, tablet, celular e impressão permanecem pendentes de conferência.

O cabeçalho de Dados da pessoa passou a exibir a situação de filiação com texto e cor, em contêiner que admite quebra. Testes verificam a classificação e a renderização; a aparência em diferentes tamanhos e a leitura com tecnologias assistivas ainda precisam de conferência real.

O diálogo de carteirinha da pessoa apresenta alerta com botões Sim e Não, cancelamento e link para o PDF emitido, mantendo os controles adaptáveis. O alerta recebe foco no fechamento, permite Escape e devolve foco ao botão de emissão. A geração e o cancelamento do diálogo, foco por teclado e apresentação em diferentes telas ainda exigem verificação interativa; não foi feita emissão real no banco.

Na correção posterior, o alerta e o cancelamento por Escape foram exercitados em Edge em computador e celular, com todas as respostas da API simuladas. O botão Cancelar não enviou requisição e o erro anterior desapareceu; as opções Sim e Não enviaram valores diferentes. Continuam pendentes teste com API autenticada e dados de teste, conferência em tablet e a navegação completa por teclado.

As classes e os handlers foram lidos, mas não foram executados testes interativos. Não se conclui que todos os controles sejam alcançáveis, que a aparência corresponda às larguras escolhidas ou que os problemas visuais se manifestem em todos os dispositivos. Executar a matriz acima com uma conta autorizada e dados adequados antes de dar a revisão por concluída; registrar o resultado e as correções nesta página.
