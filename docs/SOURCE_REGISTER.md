# Registro de fontes

| Assunto | Fonte consultada | Uso |
| --- | --- | --- |
| Recuperação e espaçamento | [Dunlosky, American Educator](https://www.aft.org/sites/default/files/dunlosky_0.pdf) | Tentativa anterior à resposta, revisão e cautela com intervalos |
| Exemplos, recuperação e estudo espaçado | [IES, Organizing Instruction and Study to Improve Student Learning](https://ies.ed.gov/ncee/WWC/PracticeGuide/1/Published) | Exemplos alternados com resolução e prática guiada |
| Narrowing e uniões | [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) | `unknown`, discriminantes, `never`; exemplos compilados com TypeScript 5.9.3 |
| Sessão e arquitetura MCP | [Architecture](https://modelcontextprotocol.io/specification/2025-11-25/architecture) e [Lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) | Recorte 2025-11-25 |
| Ferramentas MCP e stdio | [Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) e [Transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) | Laboratório stdio e verificação com SDK TypeScript 1.32.2 |
| Diagnóstico de rota | [Manual curl](https://curl.se/docs/manpage.html#--resolve) | Endereço fixado com host preservado |
| Limite de conexões | [PostgreSQL 15](https://www.postgresql.org/docs/15/runtime-config-connection.html) | Conexões, capacidade e reserva |
| AWS | [ECS load balancing](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-load-balancing.html) | Rota HTTPS e distribuição para tasks |
| Azure | [Ingress no Container Apps](https://learn.microsoft.com/en-us/azure/container-apps/ingress-environment-configuration) e [PostgreSQL privado](https://learn.microsoft.com/azure/postgresql/network/concepts-networking-private) | Exposição de API, VNet e banco privado |
| GCP e Cloudflare | [Cloud Run e Cloud SQL](https://docs.cloud.google.com/sql/docs/postgres/connect-instance-cloud-run) e [Hyperdrive](https://developers.cloudflare.com/hyperdrive/) | Diferença entre execução regional, edge e banco existente |
| Angular e RxJS | [ErrorHandler](https://angular.dev/api/core/ErrorHandler) e [auditTime](https://rxjs.dev/api/operators/auditTime) | Sinais e tratamento de erro, amostragem verificada com RxJS 7.8.2 |
| Evals | [OpenAI Evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices) | Casos, métricas por categoria e avaliação humana |
| Scrum | [Scrum Guide 2020](https://scrumguides.org/scrum-guide) e [Manifesto Ágil](https://agilemanifesto.org/iso/ptbr/principles.html) | Objetivos, incremento, renegociação e qualidade |

## V17

Os campos de versão e os links oficiais ficam nas aulas em `content/v17-cloud.json` e `content/v17-frontend.json`. Leia o link da API na versão usada pelo seu projeto. Referências de preço não são snapshots de tarifas.

| Área | Referências principais |
| --- | --- |
| JavaScript e plataforma Web | [ECMAScript](https://tc39.es/ecma262/), [HTML Living Standard](https://html.spec.whatwg.org/), [Streams](https://streams.spec.whatwg.org/) |
| Frameworks | [React render/commit](https://react.dev/learn/render-and-commit), [Angular zoneless](https://angular.dev/guide/zoneless), [Next self-hosting](https://nextjs.org/docs/app/guides/self-hosting) |
| Domínio, DNS e HTTPS | [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446), [ACME no Let’s Encrypt](https://letsencrypt.org/docs/challenge-types/), [Route 53](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-to-aws-resources.html), [Cloudflare Strict](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) |
| Objetos | [S3 URLs assinadas](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html), [R2](https://developers.cloudflare.com/r2/api/s3/presigned-urls/), [Azure Blob](https://learn.microsoft.com/en-us/azure/storage/blobs/storage-blobs-introduction), [GCS](https://docs.cloud.google.com/storage/docs/resumable-uploads) |
| Banco | [Aurora](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/CHAP_AuroraOverview.html), [Neon](https://neon.com/docs/connect/connection-pooling), [Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits), [Cloud SQL](https://docs.cloud.google.com/sql/docs/postgres/managed-connection-pooling) |
| Operação | [GitHub Actions OIDC](https://docs.github.com/en/actions/concepts/security/openid-connect), [OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/), [FinOps Framework](https://www.finops.org/framework/) |

A estrutura de exemplo, recuperação, prática, feedback e variação segue as fontes pedagógicas registradas acima.
