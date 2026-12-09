import type { Status, Order } from './orders.ts';

export const captions = { aberta: 'Aberta', 'em-andamento': 'Em andamento', concluida: 'Concluída' };
export const seed: Order[] = [
  { id: '42', status: 'aberta', description: 'Troca de filtro de óleo' },
  { id: '43', status: 'em-andamento', description: 'Inspeção do sistema de freios' },
  { id: '44', status: 'concluida', description: 'Revisão do motor de partida' },
];

export type Scenario = 'normal' | 'invalid' | 'race' | 'unavailable' | 'unauthorized' | 'forbidden' | 'volume';
export type Filter = 'all' | Status;
export const scenarios = [
  ['normal','Resposta normal'], ['invalid','Dados inválidos'], ['race','Resposta antiga chega depois'],
  ['unavailable','Falha temporária 503'], ['unauthorized','Sessão ausente 401'],
  ['forbidden','Acesso negado 403'], ['volume','1.000 ordens'],
] as const;

export async function listOrders(scenario: Scenario, filter: Filter, retry: boolean, signal: AbortSignal) {
  const delay = scenario === 'race' && filter === 'aberta' ? 850 : 90;
  // O cenário de corrida representa uma origem que já terminou o processamento
  // e ainda entrega a resposta, mesmo se o cliente pediu cancelamento.
  await new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('Busca cancelada', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, delay);
    if (scenario !== 'race') {
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort, { once: true });
    }
  });
  if (scenario === 'unauthorized') return { status: 401, body: null };
  if (scenario === 'forbidden') return { status: 403, body: null };
  if (scenario === 'unavailable' && !retry) return { status: 503, body: null };
  if (scenario === 'invalid') return { status: 200, body: [{ id: '42', description: 'Exemplo', status: 'desconhecido' }] };
  const orders = scenario === 'volume'
    ? Array.from({ length: 1000 }, (_, index) => ({ ...seed[index % seed.length], id: String(index + 1) }))
    : seed;
  return { status: 200, body: orders.filter((order) => filter === 'all' || order.status === filter) };
}
