import type { State, Action, Order } from '../src/orders.ts';

export function parseOrders(_input: unknown): Order[] {
  // Etapa 2. Valide a lista, os campos, o status e a unicidade de cada id.
  throw new Error('Implemente parseOrders em starter/orders.ts.');
}

export function reduceOrders(state: State, action: Action): State {
  if (action.type === 'start') return { kind: 'loading', requestId: action.requestId };
  // Etapa 4. Proteja a busca atual contra respostas anteriores e distingua seus resultados.
  return state;
}
