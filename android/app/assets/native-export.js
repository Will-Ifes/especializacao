(() => {
  let port;
  window.addEventListener('message', (event) => {
    if (event.source === null && event.data === 'academy-export-v1' && event.ports.length === 1) {
      port?.close();
      port = event.ports[0];
    }
  });

  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || !this.href.startsWith('blob:')) return click.call(this);
    const name = this.download;
    const href = this.href;
    // Start fetching before the offline Academy revokes its temporary URL.
    fetch(href).then((response) => response.blob()).then(async (blob) => {
      if (!port) throw new Error('Conexão de exportação indisponível.');
      if (blob.size > 8 * 1024 * 1024) throw new Error('O arquivo excede 8 MB.');
      port.postMessage(JSON.stringify({name,text:await blob.text()}));
    }).catch((error) => {
      if (typeof toast === 'function') toast(error.message);
      else alert(error.message);
    });
  };
})();
