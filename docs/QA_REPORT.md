# Relatório de QA · V16

| Verificação | Resultado |
| --- | --- |
| Integridade do baseline | HTML V15 idêntico ao anexo e ao arquivo do pacote de continuidade; SHA-256 1c19bcdbf6517e6e58c2ab9f1e1ece8392e6a165d6d537c4a979cc7f49f5956c |
| Build estático | 759 aulas, 123 trilhas, 7 escolas, 206 entradas de laboratórios no HTML, 579 questões objetivas e 759 perguntas abertas. IDs e áreas primárias íntegros. HTML com cerca de 2,54 MiB, abaixo do orçamento de 3 MiB |
| Testes com Node | 18 aprovados. Incluem 12 do núcleo V15, compilação TypeScript em strict com casos negativos, 10 mil cards, RxJS com tempo virtual, MCP por stdio e interoperabilidade com cliente SDK |
| Navegador offline | Chromium 158 headless. Jornadas em 360, 390, 768, 1280 e 1440 px: início, pesquisa, filtros e leitura sem rolagem horizontal de página |
| Acessibilidade da amostra | Axe sem violações nas telas testadas: início escuro, diagnóstico escuro, aula escura e aula clara. Conferidos foco, índice, menu e Escape por teclado |
| Fluxos de estudo | Diagnóstico com indicação após acerto e erro, revelar feedback, modo leitura e acesso a um laboratório herdado |
| Backup | V15 exportou JSON v1 pelo fluxo normal a partir de dados fictícios. V16 importou e preservou conclusão, anotação e revisão. Chave `frontend-pro-v1` |
| Busca | 18 amostras, seis termos em três rodadas. p50 0,3 ms, p95 1,3 ms no Chromium headless a 1440 px, índice aquecido. Tempo síncrono do handler e da construção do DOM, sem espera de pintura ou teste em dispositivo do usuário |
| Capturas | Incluídas em `dist/screenshots`: V15 desktop, V16 desktop, V16 mobile e aula V16 desktop |
| Git e CI | Histórico e tags locais no bundle. Workflow configurado. Execução remota, PRs, issues e releases GitHub pendentes de acesso autenticado à criação do repositório |

Comandos usados: `npm run build`, `npm test`, `ACADEMY_CHROMIUM=/tmp/chromium npm run test:browser` e `sha256sum -c baseline/SHA256SUMS`. Node 24.22.3, Python 3.12.16 e Chromium 158.0.8127.0 no ambiente Linux. As capturas e os JSONs de verificação saem do teste de navegador.

## Limites

Os 206 laboratórios são entradas verificadas no catálogo, com um laboratório herdado exercitado no navegador e o núcleo V15 testado separadamente. A maior parte dos laboratórios históricos exige rodada própria. O caso dos 10 mil cards verifica o redutor e o operador, sem aplicativo Angular completo ou medição visual de FPS. Os desenhos cloud são didáticos e não foram provisionados. O laboratório MCP valida o recorte local de leitura, sem transporte HTTP, autenticação remota ou publicação. A amostra automatizada de acessibilidade não cobre toda a WCAG nem substitui auditoria manual com leitor de tela. Nenhum histórico ou artefato de progresso real foi usado no teste.
