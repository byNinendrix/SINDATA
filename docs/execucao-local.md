# Execução local e validação

Última verificação: 21/12/2026. Estes passos usam PowerShell no Windows e dois terminais; comandos devem ser executados a partir da raiz do projeto, salvo indicação contrária.

## Pré-requisitos e configuração

- Node.js compatível com Vite 7 e npm. Nesta máquina foram usados Node `v20.19.0` e npm `10.8.2`.
- SQL Server acessível com a base legada e credenciais apropriadas. Copie `backend/.env.example` para `backend/.env` apenas se o arquivo não existir e configure `JWT_SECRET`, `DB_SERVER`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE`, `DB_ENCRYPT`, `DB_TRUST_SERVER_CERTIFICATE`, `PORT` e, opcionalmente, `JWT_EXPIRES_IN`. Não substitua um `.env` existente sem antes analisá-lo.
- Se necessário, crie `frontend/.env` a partir do exemplo. `VITE_API_URL` vazio usa o protocolo e o hostname da página com porta **3334** e sufixo `/api`; se preenchido, deve apontar para a API efetiva. Reinicie o Vite após alterar variáveis.
- Se as dependências estiverem ausentes, execute `npm ci` separadamente em `backend` e `frontend`. Os lockfiles são independentes.

## Desenvolvimento

Na configuração local encontrada, `backend/.env` define `PORT=3334` e o frontend usa a URL automática. Em dois terminais:

```powershell
cd backend
npm run dev
```

O comando usa `tsx watch` para reiniciar a API após alterações no código. Uma instância iniciada sem `watch` pode continuar servindo rotas antigas: na investigação da emissão, o processo anterior respondia 404 para a rota já registrada no código. A API local foi reiniciada em modo `watch` e passou a responder 401 sem autenticação e 400 para entrada autenticada inválida, sem executar emissão.

```powershell
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Abra `http://127.0.0.1:5173/login` e utilize uma conta existente autorizada. A API responde em `http://127.0.0.1:3334/api/health`. O backend escuta em `0.0.0.0` pelo código atual; limite o acesso por firewall ou configuração de rede apropriada. Encerre cada processo com Ctrl+C no respectivo terminal.

## Acesso pela rede local

Na verificação de 21/12/2026, o adaptador de rede físico tinha IPv4 `192.168.1.73` e gateway `192.168.1.254`. O computador estava conectado por Ethernet; o celular deve estar em uma rede Wi-Fi que permita comunicação com esse computador. O endereço pode mudar: confira `Get-NetIPConfiguration` e escolha o IPv4 do adaptador conectado à rede, não endereços de VPN ou adaptadores virtuais.

A configuração local usa API na porta `3334` e `VITE_API_URL` vazio, de modo que o frontend chama a API no mesmo hostname acessado, porta `3334`. Para disponibilizar o frontend na rede, com a API já iniciada:

```powershell
cd frontend
npm run dev -- --host 192.168.1.73 --port 5173 --strictPort
```

Substitua o IP pelo endereço atual do computador. A verificação manteve um processo Vite na interface `127.0.0.1:5173` e iniciou outro em `192.168.1.73:5173`, sem interromper o primeiro; o processo de rede foi iniciado em segundo plano e não é reiniciado automaticamente. Seu log está em arquivos `sindata-wifi-frontend.*.log` na pasta temporária do usuário. Confirme o processo e a porta antes de encerrá-lo.

No celular, abra `http://192.168.1.73:5173/login` e teste `http://192.168.1.73:3334/api/health`; o segundo endereço deve retornar JSON com `status: ok`. No computador ambos responderam e o preflight CORS para o endereço de rede foi aceito, mas não houve teste realizado a partir do celular. Se falhar, confirme a rede, o IPv4 atual, os processos e as portas TCP 5173 e 3334; a rede de convidados ou isolamento de clientes Wi-Fi pode impedir a comunicação. Nesta máquina, os perfis de firewall estavam desativados na verificação; nenhuma regra foi alterada. Caso estejam ativos em outro ambiente, confira as regras de entrada aplicáveis à rede local.

Este acesso usa HTTP de desenvolvimento: credenciais e dados trafegam sem TLS. Use-o apenas em rede confiável. A API atual escuta em todas as interfaces e as permissões de consulta SGS ainda não são integralmente aplicadas no SINDATA, conforme [consulta de pessoas](consulta-pessoas.md); não exponha o serviço à internet nem a redes não confiáveis.

Na sessão iniciada durante a análise, os processos foram iniciados em segundo plano sem watchdog. Para identificar os processos efetivos, consulte `Get-NetTCPConnection -State Listen -LocalPort 5173,3334` e confira cada processo antes de encerrá-lo. Logs desta sessão estão na pasta temporária do usuário como `sindata-analysis-frontend.*.log` e `sindata-analysis-backend.*.log`.

## Builds e operação histórica

`npm run build` em cada aplicação compila os respectivos projetos; `npm run start` no backend executa `dist/server.js`. O frontend incorporado ao backend depende de `frontend/dist` e da URL da API compilada no build. As configurações `.env.production` e `.env.production.local` podem fixar endereços de rede específicos: confira-as antes do build e não presuma que o build existente funciona em localhost. Os exemplos antigos do README usam a porta 3333, mas o valor real do backend vem de `PORT`.

Os scripts `scripts/start-stable.ps1`, `stop-stable.ps1` e `watchdog-stable.ps1` são voltados ao ambiente Windows histórico: o inicializador referencia um caminho absoluto de Node, encerra processos antigos e remove logs associados. Não os execute sem conferir caminhos, portas e processos existentes. `ATUALIZACAO_SERVIDOR.md` é um playbook de servidor, não uma instrução genérica para esta máquina.

## Resultado da verificação de 21/12/2026

- Frontend `/login`, módulo principal e roteador servidos por Vite: HTTP 200.
- API `/api/health`: HTTP 200 e status `ok`; rota protegida `/api/dashboard/resumo` sem token: HTTP 401.
- Conexão SQL Server e `SELECT 1`: sucesso. Consulta de catálogo encontrou as tabelas esperadas listadas na visão do projeto; não foram feitas alterações deliberadas nos dados nem aplicadas migrations.
- TypeScript do backend (`npm exec tsc -- --noEmit`) e do frontend (`npm exec tsc -- --noEmit --incremental false -p tsconfig.json`): sucesso.
- Não foram testados login real, renderização/interação em navegador, dados de dashboard, operações autenticadas ou gravações. O healthcheck sozinho não comprova o funcionamento completo.

Se o frontend abrir e não acessar a API, confira `PORT`, `VITE_API_URL`, conectividade e logs; em erros de login, confira a conectividade SQL e credenciais do usuário sem divulgar segredos. Confirme a base de destino antes de qualquer operação de manutenção ou escrita.
