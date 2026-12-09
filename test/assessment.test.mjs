import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const skills = JSON.parse(readFileSync(new URL('../content/v23-competencies.json',import.meta.url)));
const contracts = {
  plataforma: [
    (input) => {
      const n = input?.quantidade;
      const aceito = Number.isSafeInteger(n) && n >= 0 && n <= 500;
      return {aceito,quantidade:aceito ? n : null};
    },
    (input) => {
      const n = input?.segundos;
      const valido = Number.isSafeInteger(n) && n >= 1 && n <= 3600;
      return {valido,minutos:valido ? Math.ceil(n / 60) : null};
    },
  ],
  estado: [
    ({ativa,respostas}) => {
      const last = respostas.findLast(({id}) => id === ativa);
      if (!last) return {estado:'carregando',itens:[]};
      if (last.status === 200) return {estado:'pronto',itens:last.itens};
      return {estado:'erro',itens:[]};
    },
    ({veiculo,revisao,eventos}) => {
      let atual = {revisao,local:null};
      for (const event of eventos) {
        if (event.veiculo === veiculo && event.revisao > atual.revisao) {
          atual = {revisao:event.revisao,local:event.local};
        }
      }
      return atual;
    },
  ],
  acessibilidade: [
    ({origem,disponiveis,alternativa}) => [origem,alternativa].find((id) => disponiveis.includes(id)) ?? null,
    ({campos}) => campos.find((entry) => entry.visivel && entry.habilitado && entry.invalido)?.id ?? null,
  ],
  desempenho: [
    ({antes,depois,orcamento}) => {
      const median = (values) => {
        const ordenados = [...values].sort((a,b) => a - b);
        const meio = (ordenados.length - 1) / 2;
        return (ordenados[Math.floor(meio)] + ordenados[Math.ceil(meio)]) / 2;
      };
      return {mediana:median(depois),melhorou:median(depois) < median(antes),dentro:median(depois) <= orcamento};
    },
    ({antes,depois,erros,total,limitePorMil}) => {
      const ganho = antes - depois;
      return {ganho,promover:ganho > 0 && erros * 1000 <= limitePorMil * total};
    }
  ],
  operacao: [
    ({amostra,minimo,saudavel}) => !saudavel ? 'reverter' : amostra < minimo ? 'aguardar' : 'promover',
    ({restoreOk,appOk,perdaMin,objetivoPerda,tempoMin,objetivoTempo}) =>
      restoreOk && appOk && perdaMin <= objetivoPerda && tempoMin <= objetivoTempo,
  ],
  autonomia: [
    ({opcoes,teto}) => opcoes.filter((item) => item.atende && item.custo <= teto)
      .sort((a,b) => a.custo - b.custo)[0]?.id ?? null,
    ({atual,candidata,ganhoMin}) =>
      candidata.atende && (!atual.atende || atual.tempo - candidata.tempo >= ganhoMin)
        ? 'validar alternativa' : 'manter e investigar',
  ],
};
for (const skill of skills) {
  test('contrato de ' + skill.title + ' cobre desafio e reteste', () => {
    assert.equal(skill.stages.length,contracts[skill.id].length);
    for (const [index,stage] of skill.stages.entries()) {
      for (const fixture of stage.cases) {
        assert.deepEqual(contracts[skill.id][index](...fixture.call),fixture.expected,fixture.title);
      }
    }
  });
}
