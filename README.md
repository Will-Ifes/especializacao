# Software Engineering Academy

Academia offline em português brasileiro para aprofundar desenvolvimento de software, praticar diagnóstico e documentar evidências de engenharia.

## Estudar

Abra `dist/Software_Engineering_Academy_V24.html` no navegador. A edição pronta não depende de servidor, instalação, conta ou acesso à internet. Links de referência exigem internet. No GitHub, baixe o HTML nos artefatos de uma execução concluída do workflow Academy CI ou gere o arquivo com o build abaixo. Os pacotes de laboratório ficam em `labs/`.

Na página inicial, **Começar a estudar** abre uma atividade que pode ser feita sem aulas anteriores. **Ver percurso prioritário** organiza React, TypeScript, APIs, estado, testes, acessibilidade, desempenho e revisão em uma sequência de entrega. Abra **Especialização Frontend** para seguir JavaScript → Plataforma Web → TypeScript → React → Angular/RxJS → Next.js → qualidade. Em **Especialização Cloud Engineering**, siga Linux e rede → DNS e TLS → hosting → bancos → storage e CDN → playbooks → segurança → confiabilidade e SaaS. Abra **Mapa de estudos** para ver a ordem recomendada nas nove áreas ou **Laboratórios interativos** para editar, executar e comparar cenários. Use **Explorar** para buscar por assunto, escola ou nível. Em **Início**, escolha um percurso ou faça o diagnóstico rápido. Toque ou clique em um termo sublinhado para consultar definição, origem, importância, função e exemplo. O **Glossário** permite busca por nome e aliases. Em **Revisão**, retome as perguntas com data de estudo vencida. Use **Dados** para backup e referências.

Para levar seu progresso até a V24, exporte o JSON na versão anterior e importe em **Dados** na V24. Na V15, a exportação fica em **Referências e progresso**. O navegador pode vincular o armazenamento a cada caminho de arquivo. Confira uma anotação após importar e guarde a cópia exportada. Consulte [Recuperação](docs/RECOVERY.md).

- [Sessões curtas, domínio e verificação V24](docs/V24.md)
- [Estudo, mobile e avaliação por competência V23](docs/V23.md)
- [Casos reais e evidências de especialidade V22](docs/V22.md)
- [Mapa de estudo, laboratórios e competências V21](docs/V21.md)
- [Estudo guiado, revisões e rascunhos V20](docs/V20.md)
- [Bancada, prática e progresso V19](docs/V19.md)
- [Laboratório guiado React e TypeScript](labs/frontend/README.md)
- [Percurso prioritário e glossário](docs/V18.md)
- [Laboratórios Cloud](labs/cloud/README.md)
- [Projeto final V17](docs/CAPSTONE_V17.md)
- [Matriz curricular e QA V17](docs/V17.md)

## Desenvolver

Pré-requisitos do projeto: Node 22 ou posterior, Python 3.10 ou posterior e npm. O build HTML usa apenas Python e Node.

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

O build produz o HTML, a auditoria JSON e o inventário CSV em `dist/`. Os testes de navegador também geram capturas e relatórios no mesmo diretório. Se usar outro binário Chromium, defina `ACADEMY_CHROMIUM` com o caminho dele. O laboratório MCP local roda com `node labs/mcp/client.mjs V16MCP01`.

O repositório mantém o HTML V15 byte a byte em `baseline/`, os pacotes V6 a V15 em `labs/`, o conteúdo V16 em `content/` e os estilos e a experiência novos em `src/`.

- [Arquitetura](ARCHITECTURE.md)
- [Matriz e auditoria curricular](docs/CURRICULUM_MATRIX.md)
- [Relatório de QA](docs/QA_REPORT.md)
- [Fontes](docs/SOURCE_REGISTER.md)
- [Padrão editorial](docs/CONTENT_STANDARD.md)
- [Changelog](CHANGELOG.md)
- [Roadmap](ROADMAP.md)
