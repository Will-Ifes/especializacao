# Painel de ordens · React e TypeScript

Execute na raiz do projeto ou do pacote do laboratório com Node 24.

    npm ci
    npm run lab:dev

Abra o endereço local que Vite exibe. Use **Referência** para explorar o comportamento e **Implementação de estudo** para praticar com suas funções. Os arquivos relevantes são `labs/frontend/starter/orders.ts` no repositório e `starter/orders.ts` no pacote.

## Roteiro

1. **Contrato.** No modo de estudo, implemente `parseOrders`. Valide campos desconhecidos, status e IDs duplicados. Rode `npm run lab:practice`. Os testes do redutor ficam pendentes até você implementar a guarda da busca.
2. **Componentes.** Identifique o formulário de busca, lista de resultados e diálogo em `src/main.tsx`. Separe uma dessas partes em um componente mantendo o contrato. Use teclado do filtro aos detalhes e de volta ao botão.
3. **Busca concorrente.** Selecione **Resposta antiga chega depois**. Busque **Aberta** e logo depois **Em andamento**. A segunda chega antes. Abra **Depuração das requisições** para conferir IDs e duração. Ajuste `reduceOrders` no modo de estudo para ignorar respostas obsoletas.
4. **Casos negativos.** Use os cenários 401, 403, dados inválidos e 503. Confira qual estado a interface apresenta e quando oferece retry.
5. **Volume e revisão.** No cenário de 1.000 ordens, compare 25 linhas e a lista completa. Registre as mesmas condições para ambas as medições. Volte à Academy e anote evidências.

Os testes de estudo começam falhando até você preencher as funções. A referência está em `src/orders.ts`. Os cenários simulam respostas da API no aplicativo e usam ordens fictícias. A opção de limitar a lista reduz as linhas exibidas e deixa o total visível.
