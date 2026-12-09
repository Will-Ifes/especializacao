# Laboratórios de Cloud

Na Academy V17, abra **Laboratórios Cloud**. Cada roteiro identifica o que foi executado, o que depende de uma ferramenta local e o que exige conta ou domínio. Os exercícios usam dados fictícios e comandos para ambientes sob seu controle.

## CL01, CL02, CL04, CL09, CL10, CL11, CL13 e CL14

Os exemplos locais usam Node 22+ e OpenSSL 3. O laboratório sobe servidores em loopback com portas livres. Gera CA e certificados apenas no diretório temporário de teste, sem alterar o armazenamento de confiança do SO. A confiança do curl é limitada à opção `--cacert`.

```sh
node labs/cloud/demo.mjs
# Substitua PORTA_HTTP, PORTA_TLS e CA pelo JSON impresso.
curl -I http://localhost:PORTA_HTTP/orders/42
curl --cacert CA -I https://localhost:PORTA_TLS/orders/42
curl --cacert CA -I https://localhost:PORTA_TLS/assets/academy.abc123.js
curl --cacert CA -I https://localhost:PORTA_TLS/assets/inexistente.js
openssl s_client -connect localhost:PORTA_TLS -servername localhost -verify_hostname localhost -CAfile CA </dev/null
node --test test/cloud-local.test.mjs
```

O proxy é didático. Status preparado simula readiness. Os testes comparam tráfego em réplicas, candidato indisponível, promoção, rollback, falha de hostname e serial após recarga. As fixtures não são distribuições prontas dos frameworks. Para produção, siga os playbooks e escolha proxy, probes e configuração reais.

## CL02, CL03 e CL04 com frameworks

Use as versões já registradas no projeto de estudo ou selecione um recorte e grave o lockfile. O roteiro independe de uma hospedagem paga.

| Framework | Projeto mínimo | Exercício de integração |
| --- | --- | --- |
| Angular | Uma rota inicial, `/orders/:id`, asset por hash e formulário | Configure a saída do builder. Compare refresh com e sem fallback, depois faça deploy estático com caminho-base correto |
| React com Vite | Roteador, página autenticada de teste e estado de carregamento | Gere `dist`. Teste deep link, header, 404 do asset e pasta de retorno |
| Next.js | Marketing estático, catálogo revalidável e ordem com cookie de sessão fictícia | Rode build/start. Compare cache e sessões, adicione saúde e modo de servidor. Valide estratégia de cache em réplicas |
| NestJS | Health, ready e criação de job idempotente | Use `npm ci && npm run build` e execute a entrada gerada. Simule banco atrasado e rota sem permissão |
| ASP.NET Core | API mínima, health e dependência de banco | Rode `dotnet publish -c Release` e o binário publicado. Controle readiness e contexto de identidade |
| MCP | Catálogo de leitura V16 | Rode `node labs/mcp/client.mjs V16MCP01`. Para remoto, execute CL04 e documente o transporte, autenticação e limites |

Guarde o manifesto de versões com `node --version`, `npm ls --depth=0`, `ng version` ou `dotnet --info`. Separe os projetos dos testes automatizados da Academy. Status de integração real exige repetir os cenários no framework e na plataforma onde ocorrerá o deploy.

## CL06 e CL07 · S3 e R2

```sh
npm ci
node --test test/cloud-storage.test.mjs
node labs/cloud/signed-put.mjs --help
```

Os testes criam assinatura SigV4 pelo SDK oficial com chaves fictícias, validando host, caminho, headers, algoritmo e duração. Eles não enviam bytes nem exercitam autorização de bucket remoto.

Para um teste externo que você tenha autorizado, crie um bucket privado de laboratório, informe `ACADEMY_STORAGE_PROVIDER=s3` ou `r2`, `ACADEMY_STORAGE_BUCKET`, `ACADEMY_STORAGE_REGION` para S3 e `ACADEMY_R2_ACCOUNT_ID` para R2. Configure as credenciais por mecanismo da AWS ou variáveis do SDK, conforme o provedor. Não anote segredos em arquivo versionado. Permita somente Put e Head/Get no prefixo de laboratório. Defina expiração do prefixo e use arquivo pequeno e fictício. A operação usa um ID aleatório e evita alterar chaves já conhecidas.

```sh
node labs/cloud/signed-put.mjs --upload-authorized ./arquivo-ficticio.txt
```

No browser, aplique CORS para origem de teste e `PUT` com `Content-Type` e exponha `ETag` quando o cliente multipart precisar lê-lo. Para Node/NestJS, coloque `signPut` atrás de um caso de uso que valida a intenção. Para .NET, use o exemplo da aula V17OBJ03 e grave a versão NuGet usada. Reproduza assinatura com cabeçalho divergente e teste acesso cruzado em dados fictícios. Prove conclusão com Head, tamanho e política de publicação. URLs assinadas são capacidade temporária e devem ficar fora de logs.

## CL12 · Restore PostgreSQL

Precisa de Docker e imagem PostgreSQL 16. O script sobe uma instância descartável sem publicar porta, executa dump/restore com banco separado e remove apenas os recursos temporários do próprio exercício. O ambiente original continua intacto até a limpeza do laboratório. O script não acessa banco externo.

```sh
sh labs/cloud/postgres-drill.sh
```

Configure `ACADEMY_POSTGRES_IMAGE` para usar uma variante fixada por versão/digest. Anote horário e medida de restauração. Para SQL Server e Redis, compare os procedimentos documentados na aula V17DATA03. Em produção, teste restore em cópia isolada com regras de retenção e privilégios verificadas.

## CL15 · FinOps

A simulação não contém preços comerciais. Use moeda, região, unidades e data consistentes, forneça tarifas oficiais e contabilize componentes extras. Prepare estimativas com volume baixo, esperado e pico. Não inicie recursos cobrados sem autorização.
