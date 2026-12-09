# Arquitetura

| Camada | Local | Responsabilidade |
| --- | --- | --- |
| Baseline | `baseline/` | Fonte cumulativa V15 com hash, dados, interface herdada, avaliação e persistência |
| Conteúdo novo | `content/v16.json` | Trilhas, objetivos práticos, IDs, pré-requisitos, exemplos, exercícios, perguntas e fontes |
| Apresentação nova | `src/` | Início, catálogo, pesquisa, diagnóstico e leitura |
| Build | `tools/build.py` | Preserva dados herdados, valida chaves e relações, combina fontes e gera inventário |
| Execução de laboratórios | `labs/` | Pacotes autônomos e exemplos Node, separados do armazenamento de estudo |
| Avaliação e estado | Runtime V15 | Revisão espaçada, níveis 0–6, anotações e backup JSON v1 com `frontend-pro-v1` |

A distribuição concatena os módulos de V16 em um HTML único. O primeiro termo de busca constrói em memória um índice normalizado de texto e sinônimos. A renderização monta a página ativa e o catálogo filtrado. As aulas herdadas ficam carregadas na memória para garantir estudo offline. O limite de tamanho definido para o HTML desta linha é 3 MiB. Se o inventário começar a exceder esse limite, medir a abertura e comparar divisão em arquivos offline compatível com a política de armazenamento.

O importador herdado lê JSON, aplica validação por campo e pede confirmação antes de substituir o estado. V16 conserva formato e chave. A navegação mantém os IDs das aulas. Conteúdo com HTML ou código aparece escapado na interface de leitura. O laboratório MCP usa subprocesso Node de dados fixos e `stdio`. O leitor offline não inicia processos nem chama serviços automaticamente.

## ADR 001 · Build estático com HTML autônomo

| Alternativa | Benefício | Custo nesta etapa |
| --- | --- | --- |
| Editar o HTML monolítico | Entrega imediata em um arquivo | Conteúdo, estilos e avaliação continuam acoplados no fonte editável |
| Build estático modular | Compatibilidade offline com organização incremental e verificação de IDs | Ainda depende de pontos de integração no runtime antigo |
| React e Vite | Componentes, composição e ecossistema de testes | Reescrita de fluxos, novo runtime e validação extensa do backup |
| Next.js | Rotas e recursos de publicação em servidor | Aumenta escopo e não resolve por si só o requisito de arquivo único offline |

Adotado o build estático modular. Aplique o hash da V15 antes de gerar a edição. Migrações maiores devem demonstrar compatibilidade real do backup e rollback. A próxima extração prevista é a persistência e avaliação, mantendo testes de contrato em torno do formato atual.
