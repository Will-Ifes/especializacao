# Recuperação e continuidade

## Progresso

1. Na sua edição anterior, exporte o backup JSON em **Dados**. Na V15, abra **Referências e progresso** para exportar.
2. Abra a V23.1 e vá a **Dados**, seção **Seus dados**. Selecione o JSON e confirme a substituição.
3. Confira conclusão, revisão e anotações de uma aula conhecida. O backup da V23 também inclui os rascunhos da bancada e as respostas dos casos de revisão. Exporte novo backup após estudar.
4. Para retornar à V15, abra o original em `baseline/` e importe o backup da V15. Um backup V17 pode conter IDs desconhecidos na V15. A V15 descarta esses IDs ao importar.

## Continuidade do projeto

O projeto usa o repositório privado [Will-Ifes/especializacao](https://github.com/Will-Ifes/especializacao). Para desenvolver com uma conta autorizada:

```sh
gh repo clone Will-Ifes/especializacao
cd especializacao
npm ci
npm run build
npm test
```

O HTML offline sai em `dist/Software_Engineering_Academy_V23_1.html`. Quem tiver o pacote offline original também pode recuperar os commits da entrega local:

```sh
git clone --branch main /caminho/software-engineering-academy.bundle software-engineering-academy
```

Guarde exports de progresso e o diagnóstico profissional fora do repositório. O HTML-base conserva referências a cenários profissionais do material. Revise conteúdo e direitos antes de compartilhar.
