import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialState, parseOrders, reduceOrders, type Order } from './orders.ts';
import * as starter from '../starter/orders.ts';
import { captions, listOrders, scenarios, type Filter, type Scenario } from './scenarios.ts';
import './style.css';

const mode = new URLSearchParams(location.search).get('modo') === 'pratica';
const model = mode ? starter : { parseOrders, reduceOrders };
type Timeline = { id: number; label: string; ms: number };

function App() {
  const [scenario, setScenario] = useState<Scenario>('normal');
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(true);
  const [state, dispatch] = useReducer(model.reduceOrders, initialState);
  const [selected, setSelected] = useState<Order | null>(null);
  const [timeline, setTimeline] = useState<Timeline[]>([]);
  const latest = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  function log(entry: Timeline) { setTimeline((items) => [...items.slice(-23), entry]); }

  async function search(nextFilter: Filter, retry = false) {
    const requestId = ++latest.current;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const start = performance.now();
    dispatch({ type: 'start', requestId });
    log({ id: requestId, label: 'Busca ' + nextFilter, ms: 0 });
    try {
      const response = await listOrders(scenario, nextFilter, retry, controller.signal);
      const report = (label: string) => log({ id: requestId, label, ms: Math.round(performance.now() - start) });
      if (response.status !== 200) {
        const message = response.status === 503 ? 'Serviço temporariamente indisponível.'
          : response.status === 401 ? 'Entre novamente para consultar ordens.' : 'Você não tem acesso a estas ordens.';
        dispatch({ type: 'reject', requestId, message, canRetry: response.status === 503 });
        report('HTTP ' + response.status);
        return;
      }
      const orders = model.parseOrders(response.body);
      dispatch({ type: 'resolve', requestId, orders });
      report(requestId === latest.current ? 'Resposta atual' : 'Resposta antiga · teste a UI');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      const message = error instanceof Error ? error.message : 'Erro inesperado.';
      dispatch({ type: 'reject', requestId, message, canRetry: false });
      log({ id: requestId, label: message, ms: Math.round(performance.now() - start) });
    }
  }

  function showOrder(order: Order, button: HTMLButtonElement) {
    opener.current = button;
    setSelected(order);
    dialog.current?.showModal();
  }

  const orders = state.kind === 'ready' ? state.orders : [];
  return <main>
    <header><h1>Painel de ordens</h1><p>Laboratório de React e TypeScript · {mode ? 'Implementação de estudo' : 'Referência'}</p>
      <a href={mode ? '?' : '?modo=pratica'}>{mode ? 'Abrir referência' : 'Abrir implementação de estudo'}</a></header>
    <form onSubmit={(event) => { event.preventDefault(); void search(filter); }}>
      <label>Cenário <select value={scenario} onChange={event => setScenario(event.target.value as Scenario)}>
        {scenarios.map(([id,label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Status <select value={filter} onChange={event => setFilter(event.target.value as Filter)}>
        <option value="all">Todos</option>
        {Object.entries(captions).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <button type="submit">Buscar ordens</button>
      <label className="checkbox"><input type="checkbox" checked={limit} onChange={event => setLimit(event.target.checked)} /> Exibir até 25 linhas</label>
    </form>
    <section aria-labelledby="results-title">
      <h2 id="results-title">Resultados</h2>
      <p role="status">{state.kind === 'loading' ? 'Carregando ordens…'
        : state.kind === 'empty' ? 'Nenhuma ordem corresponde ao filtro.'
        : state.kind === 'ready' ? orders.length + ' ordem(ns) encontrada(s).' : ''}</p>
      {state.kind === 'idle' && <p>Escolha um cenário e busque as ordens.</p>}
      {state.kind === 'error' && <div><p role="alert">{state.message}</p>
        {state.canRetry && <button onClick={() => void search(filter, true)}>Tentar novamente</button>}</div>}
      {orders.length > 0 && <ul>{(limit ? orders.slice(0,25) : orders).map(order => <li key={order.id}>
        <button onClick={(event) => showOrder(order,event.currentTarget)}>{order.description}</button>
        <span>{captions[order.status]}</span>
      </li>)}</ul>}
      {limit && orders.length > 25 && <p>Mostrando 25 de {orders.length}. Desmarque o limite para comparar o custo.</p>}
    </section>
    <details><summary>Depuração das requisições</summary>
      <ol>{timeline.map((entry,index) => <li key={index}>#{entry.id} · {entry.label} · {entry.ms} ms</li>)}</ol>
    </details>
    <dialog aria-labelledby="order-title" ref={dialog} onClose={() => opener.current?.focus()}>
      <h2 id="order-title">{selected?.description}</h2>
      <p>Ordem {selected?.id} · {selected && captions[selected.status]}</p>
      <form method="dialog"><button>Fechar detalhes</button></form>
    </dialog>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
