# Checklist do playbook Maker — recorte inicial SGS

Referência: [dossiê](sgs-dossie-engenharia-reversa.md), análise de 21/12/2026. `[x]` significa concluído **apenas no recorte declarado**; `[ ]` significa pendente, incompleto ou não aplicável sem decisão adicional.

## Seção 3 — execução por etapa

- [x] 1. Confirmar conexão local, banco, versão e collation; identificar encoding declarado de arquivo amostrado. Encoding dos demais arquivos e transporte precisam de conferência individual.
- [ ] 2. Inventário físico: schemas, objetos relevantes, colunas, índices e FKs do núcleo foram examinados; falta DDL completo, índices/constraints de todo o recorte, dependências indiretas e permissão de visibilidade no catálogo.
- [ ] 3. Material bruto: consultado diretamente no banco; exportação integral não realizada, pois descritores podem conter dados pessoais ou segredos. Definir armazenamento restrito e sanitização antes de qualquer cópia.
- [ ] 4. Profiling de XML de todas as regras e identificação de erros de parsing pendentes.
- [ ] 5. Leitura parcial de XML de regras selecionadas, com operação, tabelas e chamadas; falta conversão legível abrangente, condições, `RETURN`, preservação segura do original e auditoria sistemática de IDs/nomes.
- [ ] 6. Formulários principais, fontes, eventos selecionados e botões de filiação identificados; faltam todos os bindings, abas, lookups, validações, comandos de escrita e parâmetros.
- [ ] 7. Catálogo `FR_MENU` e menu.xml amostrado vazios; rastrear menu customizado, aberturas por regra, dependências e outras entradas.
- [ ] 8. Relatórios relevantes identificados por nome e ID; faltam extração Delphi/RTM, parâmetros, SQL, pipelines, fórmulas e acesso.
- [ ] 9. Arquivos gerados de dois botões comparados aos eventos do banco; resta cruzar regras, variantes e versões, respeitando encoding.
- [ ] 10. Tabelas de identidade, permissões próprias, variável de sessão e filtro de uma grade identificados; faltam procedência completa, precedência, controles no servidor, ausência de vínculos e tarefas.
- [ ] 11. Views/funções selecionadas e ausência de triggers do núcleo no catálogo visível observadas; faltam demais funções, procedures, triggers relacionados e dependências cruzadas.
- [ ] 12. Agregações de cardinalidade, órfãos e associação executadas; faltam investigar estados, chaves candidatas, divergências entre critérios e demais anomalias sem divulgar registros.
- [ ] 13. Dossiê e este checklist criados; a especificação integral, índice completo de evidências e matriz de transição continuam pendentes.

## Checklist de completude do playbook, aplicado ao recorte

**Plataforma e rastreabilidade**

- [x] Identificador `SIF` separado de banco `SINTESE`; versão e collation registrados.
- [ ] Inventário completo de telas, componentes, regras, relatórios, menus, ACL e tarefas; associação de fontes a versão implantada.
- [ ] Evidência de execução em runtime, quando necessária. Nenhum comportamento foi rotulado como executado.

**Modelo físico e ontologia**

- [ ] Completar tipos, defaults, nulos, chaves, índices, views, funções, triggers e dependências para o recorte e módulos relacionados.
- [ ] Explicar valores, cardinalidades, vínculos sem FK, órfãos, estados e fontes de histórico com contraexemplos.
- [ ] Classificar núcleo, associações, catálogos, derivados e outros módulos; formular glossário operacional.

**Telas e operações**

- [ ] Cobrir menu, subformulários, regras, importações, integrações e outras entradas de consulta/edição.
- [ ] Rastrear inclusão, alteração, exclusão, filiação, desfiliação, reentrada, sincronização e LGPD até efeitos, ramos, transação e conflitos.
- [ ] Comparar variantes e reconciliar referências por ID e nome sem suposição de precedência.

**Acesso e escopo**

- [ ] Documentar identidade, grupos, permissões Maker e próprias, perfis de consulta/edição, sessão e escopo por ente/registro.
- [ ] Determinar como são tratados usuário sem grupo, sem ACL ou sem empresa, e como são filtrados relatórios, lookups, tarefas e integrações.
- [ ] Validar controles reais de servidor e runtime com casos autorizados, em ambiente próprio, sem alterar a cópia de evidência.

**Relatórios, integrações e runtime**

- [ ] Mapear relatórios, indicadores e controles de acesso, bem como contratos, efeitos e falhas de integrações.
- [ ] Identificar produtores/consumidores/limpeza de sessão e distinguir tarefas de timers; não descartar caminhos por falta de evidência.

**Especificação e encerramento**

- [x] Dossiê separa fatos confirmados, inferências e questões não determinadas; não declara teste de runtime inexistente.
- [ ] Cada caso de uso precisa de jornada verificável, pré-condições, persistência esperada e decisões de compatibilidade.
- [ ] Auditoria de publicação e privacidade deve ser repetida após qualquer extração futura; o playbook original não foi alterado.
