function simulateRoute({ dns, tls, mode, redirects, ready }) {
  if (!dns) return { stage: 0, message: 'DNS sem resposta válida. Investigue autoridade, cache, delegação e DNSSEC antes de tentar HTTP.' };
  if (mode === 'flexible' && redirects) return { stage: 2, message: 'Loop: a borda faz HTTP até a origem, que força HTTPS. Configure e teste TLS na origem antes de usar Full (Strict).' };
  if (mode === 'strict' && !tls) return { stage: 2, message: 'Certificado da origem inválido para o nome. Compare SAN, confiança, data e cadeia intermediária.' };
  if (!ready) return { stage: 3, message: 'A borda respondeu, mas a origem não está pronta. Confira health check, porta e processo.' };
  return { stage: 4, message: mode === 'strict' ? 'Fluxo pronto com TLS validado até a origem.' : 'Resposta HTTP disponível. Revise a proteção real de cada salto.' };
}

function simulateScale({ limit, reserve, workers, pool, replicas, rolling }) {
  const available = Math.max(0, limit - reserve - workers);
  const requested = (replicas + rolling) * pool;
  return { available, requested, maximum:Math.floor(available / pool), fits:requested <= available };
}

function simulateCost({ fixed, gigabytes, perGB, millionRequests, perMillion, transfer, perTransfer }) {
  return fixed + gigabytes * perGB + millionRequests * perMillion + transfer * perTransfer;
}

function mountCloudSimulator(mode, host) {
  const route = mode === 'route';
  const scale = mode === 'scale';
  const numbers = scale
    ? [['limit','Conexões no banco',120,0],['reserve','Reserva',20,0],['workers','Conexões dos workers',16,0],
      ['pool','Pool por réplica',12,1],['replicas','Réplicas da API',6,0],['rolling','Extras do deploy',2,0]]
    : [['fixed','Custos fixos mensais',0,0],['gigabytes','GB-mês armazenados',0,0],['perGB','Tarifa por GB-mês',0,0],
      ['millionRequests','Milhões de operações',0,0],['perMillion','Tarifa por milhão',0,0],
      ['transfer','GB de transferência',0,0],['perTransfer','Tarifa por GB transferido',0,0]];
  const routeFields = `<label>Modo da origem <select name="mode"><option value="strict">Full (Strict)</option><option value="full">Full</option><option value="flexible">Flexible</option></select></label>
    <label><input name="dns" type="checkbox" checked> DNS resolve</label>
    <label><input name="tls" type="checkbox" checked> Certificado de origem válido</label>
    <label><input name="redirects" type="checkbox" checked> Origem redireciona HTTP</label>
    <label><input name="ready" type="checkbox" checked> Origem pronta</label>`;
  host.innerHTML = `<div class="cloud-sim">
    <h3>${route ? 'Acompanhe o caminho da requisição' : scale ? 'Calcule o orçamento de conexões' : 'Compare custo com suas tarifas'}</h3>
    <p>Simulação didática. Ajuste os parâmetros e preveja o resultado antes de atualizar.</p>
    <form>
      <div class="cloud-fields">${route ? routeFields : numbers.map(([name,label,value,min]) =>
        `<label>${label} <input name="${name}" type="number" value="${value}" min="${min}" max="1000000000" step="${scale ? '1' : 'any'}" required></label>`).join('')}</div>
      <button type="submit">Simular</button>
    </form>
    ${route ? '<ol class="flow-diagram" aria-label="Etapas da requisição"></ol>' : ''}
    <p class="cloud-output" role="status"></p>
  </div>`;
  const form = $('form',host);
  const status = $('.cloud-output',host);
  const update = () => {
    const data = new FormData(form);
    if (route) {
      const result = simulateRoute({mode:data.get('mode'),dns:data.has('dns'),tls:data.has('tls'),
        redirects:data.has('redirects'),ready:data.has('ready')});
      const labels = ['DNS','Navegador','Borda','Origem'];
      $('.flow-diagram',host).innerHTML = labels.map((label,index) =>
        `<li class="${index < result.stage ? 'flow-ok' : index === result.stage ? 'flow-stop' : ''}" style="--delay:${index * 110}ms">${label}<small>${index < result.stage ? 'ok' : index === result.stage ? 'falha' : 'aguarda'}</small></li>`).join('');
      status.textContent = result.message;
      return;
    }
    const values = Object.fromEntries(numbers.map(([key]) => [key,Number(data.get(key))]));
    if (scale) {
      const result = simulateScale(values);
      status.textContent = `Limite útil: ${result.available}. Demanda: ${result.requested}. Máximo de réplicas: ${result.maximum}. ${result.fits ? 'Cabe no orçamento.' : 'Excede o orçamento.'}`;
      return;
    }
    status.textContent = `Total simplificado: ${simulateCost(values).toLocaleString('pt-BR',{maximumFractionDigits:2})} na moeda escolhida.`;
  };
  form.addEventListener('submit',(event) => { event.preventDefault(); update(); });
  update();
}
