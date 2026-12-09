export type Status = 'aberta' | 'em-andamento' | 'concluida';
export type Order = { id: string; description: string; status: Status };
type State =
  | { kind: 'idle'; requestId: 0 }
  | { kind: 'loading'; requestId: number }
  | { kind: 'empty'; requestId: number }
  | { kind: 'ready'; requestId: number; orders: Order[] }
  | { kind: 'error'; requestId: number; message: string; canRetry: boolean };
type Action =
  | { type: 'start'; requestId: number }
  | { type: 'resolve'; requestId: number; orders: Order[] }
  | { type: 'reject'; requestId: number; message: string; canRetry: boolean };

export const initialState: State = { kind: 'idle', requestId: 0 };

export function isStatus(value: unknown): value is Status {
  return value === 'aberta' || value === 'em-andamento' || value === 'concluida';
}

export function parseOrders(input: unknown): Order[] {
  if (!Array.isArray(input)) throw new TypeError('Formato de lista inválido.');
  const ids = new Set<string>();
  return input.map((order: unknown, index) => {
    if (!order || typeof order !== 'object' || !('id' in order) ||
        !('description' in order) || !('status' in order) ||
        typeof order.id !== 'string' || !order.id.trim() || ids.has(order.id) ||
        typeof order.description !== 'string' || !order.description.trim() || !isStatus(order.status)) {
      throw new TypeError('Ordem inválida na posição ' + index + '.');
    }
    ids.add(order.id);
    return { id: order.id, description: order.description, status: order.status };
  });
}

export function reduceOrders(state: State, action: Action): State {
  if (action.type === 'start') {
    return action.requestId > state.requestId ? { kind: 'loading', requestId: action.requestId } : state;
  }
  if (state.kind !== 'loading' || action.requestId !== state.requestId) return state;
  if (action.type === 'reject') {
    return { kind: 'error', requestId: state.requestId, message: action.message, canRetry: action.canRetry };
  }
  return action.orders.length
    ? { kind: 'ready', requestId: state.requestId, orders: action.orders }
    : { kind: 'empty', requestId: state.requestId };
}

export type { State, Action };
