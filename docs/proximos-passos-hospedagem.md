# Proximos passos para Git e hospedagem

Atualizado em 2026-08-10.

## Estado atual do projeto

- O projeto e um app Node.js/Express que serve a interface estatica em `public/` e APIs em `src/server.js`.
- O comando de producao ja existe: `npm start`.
- O app ja respeita `PORT`, entao funciona em plataformas que injetam a porta automaticamente.
- A pasta `secrets/` foi colocada no `.gitignore` para evitar versionar a chave do Google Cloud.
- O Basic Auth foi removido do codigo em 2026-08-06; a interface e as APIs ficam abertas para quem tiver acesso a URL.
- Desde 2026-08-07, a unica entrada de imagens e a importacao por SKU da VTEX; o upload manual e `/api/upload` foram removidos.
- A compressao padrao esta ativa com qualidade 90 e largura maxima de 1000 px.
- Desde 2026-08-10, listas VTEX sao divididas automaticamente em lotes de 3 SKUs por requisicao para respeitar o limite sincrono de 60 segundos da Netlify; o total colado continua sem limite artificial.
- O polling de progresso foi removido da interface porque tarefas em memoria nao sao confiaveis entre instancias serverless e as consultas a cada 650 ms podiam atingir o rate limit.

## Diagnostico de producao em 2026-08-06

Concluido no codigo local:

- middleware, configuracao e variaveis de exemplo do Basic Auth removidos;
- teste automatizado cobrindo `/`, `/api/health` e `/api/config` sem autenticacao;
- dependencias atualizadas para eliminar os alertas de seguranca de severidade alta encontrados no `npm audit`;
- limite de 60 requisicoes por minuto configurado no Express para `/api`, alem da declaracao nativa da Netlify para a Function;
- identificacao do cliente no limitador baseada primeiro nos headers de IP enviados pela Netlify, com fallback seguro para execucao local;
- cabecalhos de seguranca configurados no `netlify.toml`;
- binarios Linux x64 do `sharp` incluidos explicitamente no bundle da Function para permitir deploy feito a partir de macOS;
- build e verificacao de sintaxe preparados para a validacao final.
- validacao local conectada ao ambiente atual: `/api/config` respondeu `200`, `ready: true`, `vtexEnabled: true`, nenhuma variavel obrigatoria ausente e `/api/folders` listou 24 pastas.

Estado validado em producao em 2026-08-06:

- `https://integracao-storage-mktplc.netlify.app/` responde `200` sem solicitar login;
- `/api/health`, `/api/config` e `/api/folders` respondem `200` sem autenticacao;
- `/api/config` mostra `ready: true`, `vtexEnabled: true`, `credentialMode: inline`, nenhuma variavel obrigatoria ausente e nao publica mais `authEnabled`;
- a listagem retornou 24 pastas do bucket;
- a chave e o token VTEX do ambiente local foram sincronizados como segredos no contexto `production` da Netlify depois que o teste inicial identificou credenciais remotas antigas;
- uma importacao real do SKU `127328` retornou `201`, encontrou, baixou, comprimiu e enviou 5 imagens sem avisos;
- um link publico do teste respondeu `200`; os 5 objetos de validacao foram removidos em seguida e a pasta de teste ficou sem objetos;
- o rate limit foi validado no deploy final com 70 chamadas: 57 responderam `200` e 13 foram bloqueadas com `429`, incluindo o header `60-in-1min`;
- `APP_BASIC_AUTH_USER` e `APP_BASIC_AUTH_PASSWORD` foram removidas do ambiente Netlify;
- o projeto Netlify nao possui deploy continuo conectado ao GitHub; as publicacoes de producao deste ciclo foram feitas pelo Netlify CLI autenticado.

Estado validado em producao em 2026-08-07:

- o deploy `6a75df98fe45876d0798e7d1` foi publicado em `https://integracao-storage-mktplc.netlify.app`;
- a interface publica oferece somente a importacao por SKU da VTEX e nao possui seletor de arquivo nem fluxo de upload manual;
- `/api/config` responde `ready: true`, `vtexEnabled: true` e `imageCompression` com `enabled: true`, `quality: 90` e `maxWidth: 1000`;
- a resposta de configuracao nao expoe mais `maxFilesPerUpload` nem `maxFileSizeMb`, e `POST /api/upload` responde `404`;
- uma importacao real do SKU `127328` retornou `201`, processou 5 de 5 imagens sem avisos e gerou todas com largura de 1000 px;
- os 5 objetos usados no teste foram excluidos individualmente, e a consulta final confirmou zero objetos restantes no prefixo temporario.

Correcao da falha de comunicacao validada em producao em 2026-08-10:

- causa confirmada: todos os SKUs eram processados em uma unica Function sincrona, mas a Netlify limita esse tipo de execucao a 60 segundos;
- o polling a cada 650 ms foi removido, evitando consultas de progresso incompatíveis com estado em memoria serverless e consumo desnecessario do rate limit;
- a interface agora divide automaticamente a lista em lotes internos de 3 SKUs, mantendo o total colado sem limite artificial;
- os defaults efetivos foram corrigidos e confirmados em `/api/config`: lote 3, 3 retentativas VTEX e 5 retentativas de upload;
- o deploy `6a79cf67d06c6697c47f72ee` foi publicado e a interface processou 4 SKUs de validacao em dois lotes (3 + 1), concluindo sem falha de comunicacao;
- os SKUs de validacao eram inexistentes para testar o transporte sem gravar imagens; a consulta final confirmou zero objetos no prefixo temporario;
- um teste diagnostico separado com o SKU real `127328` havia processado 5 imagens em aproximadamente 9 segundos; os 5 objetos foram removidos individualmente depois da verificacao.

Referencia: https://docs.netlify.com/build/functions/configuration/#default-values

Proximos cuidados operacionais:

1. A URL agora e publica. Qualquer visitante pode listar/criar pastas e gravar imagens, dentro dos limites configurados; monitore acessos e custos.
2. Monitorar a protecao contra abuso: limite de 60 requisicoes por minuto por instancia/IP. Como Functions podem escalar horizontalmente, esse limitador nao substitui WAF/rate limit centralizado para cenarios de alto risco.
3. Para lotes grandes e progresso confiavel, usar o script de terminal ou migrar a API para um Web Service Node persistente.
4. Configurar alertas de erro e custo e manter um procedimento de rotacao da service account.
5. Acompanhar a atualizacao do `@google-cloud/storage`: o `npm audit` ainda reporta um alerta moderado transitivo em `uuid`, sem atualizacao direta segura indicada para a versao atual do SDK.

## Recomendacao inicial

Para este projeto, o caminho mais simples e hospedar como Web Service Node.js em Render ou Railway.

Vercel e Netlify sao melhores para frontends estaticos e funcoes pequenas. Aqui o app baixa e processa imagens da VTEX com `sharp` antes de grava-las no Google Cloud Storage, entao um processo Node persistente tende a ser mais previsivel para lotes grandes.

Referencias oficiais:

- Render: https://render.com/docs/deploy-node-express-app
- Railway: https://docs.railway.com/guides/express
- Fly.io: https://fly.io/docs/js/

## Plataformas que nao hibernam

Atualizado em 2026-06-10 com base nas documentacoes oficiais consultadas.

### Melhor equilibrio para este projeto

1. **Render pago - Web Service**
   - O plano gratis hiberna apos 15 minutos sem trafego.
   - Em instancia paga, essa limitacao do plano gratis deixa de se aplicar.
   - E uma das opcoes mais simples para conectar GitHub, configurar `npm ci`, `npm start` e variaveis de ambiente.

2. **Railway com Serverless desativado**
   - O modo Serverless e o recurso que coloca servicos para dormir quando ficam ociosos.
   - Para nao hibernar, manter o servico como deploy normal, sem Serverless/scale-to-zero.
   - Tambem e simples para deploy via GitHub e variaveis de ambiente.

3. **DigitalOcean App Platform pago**
   - O plano gratis e apenas para sites estaticos.
   - Para este app Express, seria um Web Service pago em container.
   - Boa opcao quando se quer previsibilidade e menos configuracao de servidor.

### Opcoes mais tecnicas, mas bem estaveis

4. **Fly.io com pelo menos uma Machine sempre ligada**
   - O Fly tem autostop/autostart opcional.
   - Para nao hibernar, configurar para manter uma maquina minima rodando ou desativar auto stop.
   - Melhor quando voce quer mais controle de regiao e infraestrutura.

5. **VPS propria: DigitalOcean Droplet, AWS Lightsail, Hetzner, Linode ou Hostinger VPS**
   - Nao hiberna por inatividade.
   - Normalmente e a opcao mais previsivel.
   - Exige configurar servidor Linux, Node, PM2 ou systemd, Nginx, SSL, firewall e backups.

6. **Northflank**
   - A pagina de precos informa compute sempre ligado, sem sleeping.
   - Pode ser uma boa opcao para containers, mas eu validaria custo e simplicidade antes de escolher para este caso.

### Plataformas/modos a evitar se a prioridade for nao hibernar

- **Render Free:** hiberna quando fica sem trafego.
- **Railway Serverless:** pode dormir e ter cold boot.
- **Koyeb Scale-to-Zero:** e feito justamente para escalar a zero quando nao ha trafego.
- **Heroku Eco:** hiberna apos periodo sem trafego; usar Basic ou superior se escolher Heroku.

### Sobre Netlify

Da para hospedar parte deste projeto na Netlify, mas nao no mesmo modelo atual de servidor Express sempre rodando.

A Netlify suporta Express usando **Netlify Functions**. Nesse modelo, o app Express vira uma funcao serverless chamada sob demanda, com redirects do `netlify.toml` apontando `/api/*` para a funcao. A propria documentacao da Netlify alerta que, ao rodar Express assim, passam a valer os limites de Functions, incluindo limites de execucao e memoria.

Para este projeto especifico, existem tres pontos de atencao:

1. A funcao baixa as imagens da VTEX antes de envia-las ao bucket.
2. O processamento usa `sharp`, que consome CPU/memoria e pode sofrer em lotes grandes.
3. O progresso de tarefas fica em memoria no `src/services/tasks.js`; em ambiente serverless, a importacao e a consulta em `/api/tasks/:taskId` podem cair em instancias diferentes ou em execucoes separadas.

Conclusao: **Netlify atende importacoes pequenas e medias, mas exige cautela com lotes grandes e progresso em tela**.

Se quisermos usar Netlify mesmo assim, o caminho mais seguro seria:

1. Manter o frontend estatico (`public/`) na Netlify.
2. Para lotes grandes, usar o script de terminal ou manter a API em Render, Railway, DigitalOcean App Platform ou VPS.
3. Se o volume crescer, trocar o progresso em memoria por armazenamento externo, como banco, fila ou Netlify Blobs.

Referencias oficiais:

- Express on Netlify: https://docs.netlify.com/build/frameworks/framework-setup-guides/express/
- Netlify Functions overview: https://docs.netlify.com/build/functions/overview/
- Netlify Functions configuration: https://docs.netlify.com/build/functions/configuration/

#### Adaptacao implementada para Netlify

Atualizado em 2026-06-10.

O projeto agora possui uma primeira adaptacao para Netlify:

- `netlify.toml` publica `public/` como site estatico.
- `/api/*` e redirecionado para `netlify/functions/api.mts`.
- `netlify/functions/api.mts` empacota o Express atual com `serverless-http`.
- `serverless-http` e `@netlify/functions` foram adicionados nas dependencias.
- `src/config.js` passa a preferir `Netlify.env.get(...)` quando estiver rodando em ambiente Netlify.
- Para variaveis secretas, `src/config.js` volta para `process.env` quando `Netlify.env.get(...)` retornar vazio.
- Para Netlify, `src/config.js` tambem aceita credencial GCS dividida em `GCS_CLIENT_EMAIL` e `GCS_PRIVATE_KEY_BASE64_PART1` a `PART4`, evitando uma variavel unica grande com o JSON completo.

Configuracao esperada no Netlify:

```text
Build command: npm run build
Publish directory: public
Functions directory: netlify/functions
```

Variaveis obrigatorias no Netlify:

```env
GCS_BUCKET_NAME=mktplacealpha
GCS_PROJECT_ID=flowing-flame-322416
GCS_SERVICE_ACCOUNT_JSON_BASE64=preencher
GCS_CLIENT_EMAIL=opcional_para_netlify
GCS_PRIVATE_KEY_BASE64_PART1=opcional_para_netlify
GCS_PRIVATE_KEY_BASE64_PART2=opcional_para_netlify
GCS_PRIVATE_KEY_BASE64_PART3=opcional_para_netlify
GCS_PRIVATE_KEY_BASE64_PART4=opcional_para_netlify
GCS_TOKEN_URI=https://oauth2.googleapis.com/token
GCS_URL_MODE=public
GCS_PUBLIC_BASE_URL=https://storage.googleapis.com/mktplacealpha
GCS_MAKE_PUBLIC=false
GCS_DEFAULT_PREFIX=produtos
UPLOAD_CONCURRENCY=3
GCS_UPLOAD_TIMEOUT_MS=0
GCS_UPLOAD_RETRY_LIMIT=5
GCS_RESUMABLE_UPLOAD_MIN_MB=0
VTEX_ACCOUNT_NAME=alphabeto
VTEX_API_BASE_URL=https://alphabeto.vtexcommercestable.com.br
VTEX_API_APP_KEY=preencher
VTEX_API_APP_TOKEN=preencher
```

Observacao importante: esta adaptacao permite publicar e testar na Netlify, mas uploads grandes continuam sujeitos aos limites de Functions. Se a operacao real envolver muitos arquivos por lote, manter API em servidor Node sempre ligado continua sendo o caminho mais robusto.

Validacao do deploy Netlify:

- A primeira publicacao subiu a pagina estatica, mas a Function retornou 502 por causa do bundle com `createRequire(import.meta.url)`.
- A Function foi corrigida para importar o servidor Express via ESM.
- Em seguida, a API respondeu, mas as configuracoes secretas ficaram indisponiveis porque variaveis secretas podem chegar vazias via `Netlify.env.get(...)`.
- O helper de ambiente foi ajustado para usar `process.env` como fallback quando isso acontecer.
- Na validacao de 2026-06-10, o deploy publicado em `https://integracao-storage-mktplc.netlify.app` respondeu na pagina principal e em `/api/health`, habilitou a integracao VTEX e listou 8 pastas do bucket. Esse registro e historico e deve ser revalidado apos cada deploy.
- A tentativa de gravar `GCS_SERVICE_ACCOUNT_JSON_BASE64` como variavel unica normal quebrou o build da Netlify; a variavel foi removida.
- A credencial GCS foi reconfigurada por partes menores em `GCS_CLIENT_EMAIL` e `GCS_PRIVATE_KEY_BASE64_PART1` a `PART4`.
- O deploy final publicado em `https://integracao-storage-mktplc.netlify.app` respondeu com `credentialMode: inline`, listou 8 pastas e concluiu um upload pequeno de teste com status `201` na pasta `codex-netlify-test`.

Credenciais:

- Nao registrar senhas, tokens VTEX nem service account em arquivos versionados.

### Minha escolha recomendada

Para publicar rapido e sem hibernacao, eu escolheria:

1. Render pago, se a prioridade for simplicidade.
2. DigitalOcean App Platform, se a prioridade for previsibilidade.
3. VPS, se a prioridade for menor custo fixo e controle total.

Para este projeto, eu comecaria por **Render pago** ou **DigitalOcean App Platform**. A VPS fica excelente depois, mas aumenta a responsabilidade de manutencao.

## Antes de subir para Git

1. Confirme que `.env`, `node_modules/`, `.DS_Store`, `*.log` e `secrets/` estao ignorados.
2. Nunca suba o arquivo `secrets/flowing-flame-322416-c1664e4db53e.json` para GitHub.
3. Gere a credencial em base64 para usar no painel da hospedagem:

```bash
base64 < secrets/flowing-flame-322416-c1664e4db53e.json | tr -d '\n' | pbcopy
```

4. Use o valor copiado em `GCS_SERVICE_ACCOUNT_JSON_BASE64` na plataforma de hospedagem.

## Subir para GitHub

Se ainda nao houver repositorio remoto criado:

```bash
git init
git add .
git status
git commit -m "Prepare project for hosting"
git branch -M main
```

Depois, crie um repositorio no GitHub e conecte o remoto:

```bash
git remote add origin git@github.com:SEU_USUARIO/storagemarketplace.git
git push -u origin main
```

Alternativa com GitHub CLI, se estiver autenticado:

```bash
gh repo create storagemarketplace --private --source=. --remote=origin --push
```

## Variaveis de ambiente para hospedagem

Configure estas variaveis no painel da plataforma:

```env
NODE_ENV=production
GCS_BUCKET_NAME=mktplacealpha
GCS_PROJECT_ID=flowing-flame-322416
GCS_SERVICE_ACCOUNT_JSON_BASE64=cole_o_base64_aqui
GCS_URL_MODE=public
GCS_PUBLIC_BASE_URL=https://storage.googleapis.com/mktplacealpha
GCS_MAKE_PUBLIC=false
GCS_SIGNED_URL_DAYS=7
GCS_DEFAULT_PREFIX=produtos
API_RATE_LIMIT_PER_MINUTE=60
UPLOAD_CONCURRENCY=3
GCS_UPLOAD_TIMEOUT_MS=0
GCS_UPLOAD_RETRY_LIMIT=5
GCS_RESUMABLE_UPLOAD_MIN_MB=0
IMAGE_COMPRESSION_ENABLED=true
IMAGE_QUALITY=90
IMAGE_MAX_WIDTH=1000
VTEX_ACCOUNT_NAME=alphabeto
VTEX_API_BASE_URL=https://alphabeto.vtexcommercestable.com.br
VTEX_API_APP_KEY=preencher
VTEX_API_APP_TOKEN=preencher
VTEX_MAX_EXPORT_SKUS=
VTEX_REQUEST_BATCH_SIZE=3
VTEX_REQUEST_CONCURRENCY=6
VTEX_REQUEST_RETRY_LIMIT=3
```

Nao precisa fixar `PORT` na hospedagem se a plataforma ja preencher automaticamente.

## Configuracao no Render

1. Crie um `Web Service`.
2. Conecte o repositorio GitHub.
3. Use:

```text
Build Command: npm ci
Start Command: npm start
```

4. Cadastre as variaveis de ambiente.
5. Depois do deploy, abra `/api/health` para validar que o servidor subiu.
6. Abra a URL principal e confirme que a interface carrega sem solicitar usuario e senha.

## Configuracao no Railway

1. Crie um novo projeto a partir do repositorio GitHub.
2. Configure as variaveis em `Variables`.
3. Garanta que o comando de start seja `npm start`.
4. Depois do deploy, valide `/api/health` e depois a tela principal.

## Checklist de validacao depois do deploy

- `/api/health` retorna `{ "ok": true }`.
- A tela principal abre sem solicitar usuario e senha.
- `/api/config` responde sem autenticacao e mostra `ready: true`.
- A listagem de pastas carrega sem erro.
- Uma importacao pequena por SKU da VTEX funciona com compressao 90/1000.
- O link gerado abre em aba anonima.
- A busca por SKU da VTEX funciona depois de preencher `VTEX_API_APP_KEY` e `VTEX_API_APP_TOKEN`.

## Timeout de upload para o Google Cloud Storage

- `UPLOAD_CONCURRENCY=3` permite comprimir/enviar imagens em paralelo sem abrir conexoes demais contra o Google Cloud Storage.
- `GCS_UPLOAD_TIMEOUT_MS=0` remove o timeout artificial das chamadas do cliente do Google Cloud Storage. Esta e a configuracao recomendada para rodar localmente quando uploads grandes ou internet instavel causarem erro `read ETIMEDOUT`.
- Se quiser voltar a ter limite por requisicao, use um valor em milissegundos, por exemplo `GCS_UPLOAD_TIMEOUT_MS=300000` para 5 minutos.
- `GCS_UPLOAD_RETRY_LIMIT=5` tenta reenviar automaticamente uma imagem quando a conexao quebra com erros transitorios como `write EPIPE`, `read ETIMEDOUT`, `ECONNRESET`, `ENOTFOUND`, HTTP 429 ou HTTP 5xx.
- `GCS_RESUMABLE_UPLOAD_MIN_MB=0` faz as imagens usarem upload resumable em vez de multipart. Isso evita abortar a importacao inteira por causa de uma conexao quebrada no meio do envio.
- `VTEX_REQUEST_RETRY_LIMIT=3` aplica retry nas consultas e downloads da VTEX antes de desistir de uma imagem.
- Em hospedagem, essa variavel nao remove limites da propria plataforma. Netlify Functions, Vercel Functions e similares ainda podem encerrar a execucao por limite externo mesmo com timeout do GCS desabilitado.

## Importacao grande por SKU

Para listas grandes, prefira o script de terminal em vez de deixar uma chamada HTTP aberta pela tela:

```bash
node scripts/import-vtex-skus.js \
  --prefix inverno25novos \
  --skus-file docs/imports/inverno25novos-skus.txt \
  --out docs/imports/inverno25novos-resultado.json \
  --csv-out docs/imports/inverno25novos-links.csv
```

O script consulta a VTEX, baixa as imagens, comprime conforme a configuracao atual, envia para o Google Cloud Storage e salva um JSON com resumo/avisos mais um CSV com os links finais. Ao reexecutar, ele lista a pasta de destino e pula imagens da VTEX que ja tenham metadados equivalentes no bucket; use `--resume=false` apenas se quiser forcar um novo envio completo. O JSON e o CSV finais filtram a pasta pelo conjunto atual de imagens retornadas pela VTEX e deduplicam por metadados, sem apagar objetos antigos do bucket.

Registro de 2026-06-10:

- Lista salva em `docs/imports/inverno25novos-skus.txt` com 485 SKUs.
- Importacao para `inverno25novos` concluiu com 2.099 imagens da VTEX exportadas para os 485 SKUs e 0 avisos.
- Resultado final salvo em `docs/imports/inverno25novos-resultado.json`; CSV limpo salvo em `docs/imports/inverno25novos-links.csv`.
- A pasta `inverno25novos` tinha 2.954 objetos no bucket no fechamento, incluindo objetos antigos/duplicados; o CSV final usa somente as 2.099 imagens correspondentes a lista atual da VTEX.
- As alteracoes de retry, upload resumable, script de importacao e artefatos foram preparadas para publicacao no branch `main`, que alimenta o projeto em producao.

## Riscos e proximos passos

- **Bloqueador de seguranca:** sem login, qualquer pessoa com a URL pode listar pastas, criar pastas, importar imagens da VTEX e gravar arquivos no bucket. Para producao publica, restrinja o acesso na camada de infraestrutura (por exemplo, rede privada, VPN, allowlist ou proxy corporativo) ou aceite explicitamente esse risco.
- Remover `APP_BASIC_AUTH_USER` e `APP_BASIC_AUTH_PASSWORD` do ambiente da hospedagem depois do deploy; o codigo nao usa mais essas variaveis.
- Revisar permissoes da service account para garantir acesso apenas ao bucket necessario.
- Avaliar o volume real da importacao VTEX; lotes grandes devem usar o script de terminal.
- Criar um dominio proprio depois que o deploy inicial estiver validado.
- Criar rotina de backup/rotacao da chave do Google Cloud se a chave atual ja tiver sido compartilhada fora do ambiente seguro.
- `VTEX_MAX_EXPORT_SKUS` vazio significa sem limite artificial de SKUs no app; use um numero positivo apenas se quiser rodar um piloto limitado.
