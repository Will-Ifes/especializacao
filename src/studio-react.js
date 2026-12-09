import { createElement as h, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

function OrderPreview({ result }) {
  const [order, setOrder] = useState(null);
  const lastButton = useRef(null);
  const orders = Array.isArray(result.itens) ? result.itens.filter((value) => typeof value === 'string') : [];
  const term = typeof result.termo === 'string' ? result.termo : '';
  const count = orders.length === 1 ? '1 ordem encontrada.' : `${orders.length} ordens encontradas.`;
  const feedback = result.estado === 'erro' ? 'A busca falhou.' : result.estado === 'carregando' ? 'Buscando…'
    : orders.length ? count : 'Sem ordens para exibir.';
  function dismiss() {
    setOrder(null);
    lastButton.current?.focus();
  }
  function open(event, value) {
    lastButton.current = event.currentTarget;
    setOrder(value);
  }
  return h('div', {className:'studio-react-preview'}, [
    h('h4', {key:'heading'}, 'Prévia React · Ordens da oficina'),
    h('p', {key:'term'}, `Busca: ${term}`),
    h('p', {key:'feedback',role:'status'}, feedback),
    h('ul', {key:'list'}, orders.map((value,index) =>
      h('li',{key:index},h('button', {type:'button',onClick:(event) => open(event,value)},value)))),
    order !== null && h('div', {key:'details',role:'group','aria-label':'Detalhes da ordem',
      onKeyDown:(event) => { if (event.key === 'Escape') dismiss(); },
      ref:(node) => {
        if (node) node.querySelector('button').focus();
      }},
    [
      h('p', {key:'title'}, order),
      h('button', {key:'close',type:'button',onClick:dismiss},'Fechar detalhes'),
    ]),
  ]);
}

export function mountOrderResult(element, result) {
  const root = createRoot(element);
  root.render(h(OrderPreview, {result}));
  return () => root.unmount();
}
