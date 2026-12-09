# Projeto final · SaaS de ordens e anexos

Implemente uma oficina fictícia. O cliente acompanha ordens, o operador atualiza status, a aplicação envia anexos a um bucket privado e o worker processa uma tarefa simulada. Faça primeiro a versão local. Depois publique em domínio e conta próprios autorizados, registrando quais evidências vieram de cada ambiente.

## Sequência e aceitação

| Etapa | Entrega mínima | Evidência |
| --- | --- | --- |
| Escopo e decisões | Duas alternativas reais de hosting e banco, requisitos de disponibilidade e orçamento | ADR com tecnologia escolhida, descartadas e evento que muda a decisão |
| Frontend | Landing pública, painel React ou Angular, estados completo e teclado | Teste de deep link, acessibilidade, p95 de interação em ensaio e screenshot |
| Backend e identidade | API NestJS ou ASP.NET Core, sessão ou OIDC, papel e tenant | 401 sem sessão, 403 ou 404 controlado para outro tenant, gravação idempotente |
| Dados e uploads | PostgreSQL, migrations e bucket privado, PUT direto e finalização | Restore validado e acesso cruzado negado, tamanho real conferido, expiração da intenção |
| Rede e HTTPS | DNS, nome canônico, HTTPS e origem protegida | dig/DevTools/curl, cadeia do certificado, redirect único, alarme de renovação |
| Operação | Logs com IDs, métricas, trace, worker e painéis de SLO | Reproduzir incidente de aplicação e distinguir hipótese da causa |
| Entrega contínua | Testes, build imutável, staging e promoção com rollback | Digest, workflow, prova de retorno e requisito de migração compatível |
| Recuperação | Backup e restore, RPO/RTO justificados | Integridade, tempo aferido e procedimento de failback |
| FinOps | Modelo baixo/esperado/pico com data, região, moeda e fonte | Custo por operação e limites para interromper serviço de teste |

## Defesa progressiva

1. **Explicar**. Desenhe o caminho do navegador à linha no banco e a fronteira entre UI e autorização.
2. **Implementar**. Sem assistência, adicione uma rota que anexará documento. Prove a política de acesso e o envio direto.
3. **Diagnosticar**. Com ambiente descartável, reproduza uma falha DNS/TLS e outra de readiness/pool. Informe evidência antes de corrigir.
4. **Defender**. Compare VPS, containers gerenciados e borda. Justifique deixar fora serviços que não atendem um requisito medido.
5. **Transferir**. Após sete dias, reteste um cenário diferente: provedor alternativo, pico com rollout ou restore de versão anterior.

Considere segurança, isolamento de tenant e recuperação critérios de passagem. Uma falha nesses pontos precisa de correção e novo teste antes de registrar domínio. Use referências e comandos executados no caderno da aula, sem incluir dados ou credenciais reais.
