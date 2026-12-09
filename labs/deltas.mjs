export function initialCards(size = 10000) {
  return new Map(Array.from({ length: size }, (_, id) => [id, 0]));
}

export function applyWindows(state, windows, { sampleBefore, onPublish }) {
  let received = 0;
  let applied = 0;
  let published = 0;
  for (const window of windows) {
    received += window.length;
    if (!window.length) continue;
    const work = sampleBefore ? window.slice(-1) : window;
    for (const delta of work) {
      if (!state.has(delta.id) || !Number.isSafeInteger(delta.value)) {
        throw new TypeError('Delta fora do contrato de teste');
      }
      state.set(delta.id, delta.value);
      applied++;
    }
    const snapshot = [...state.entries()].slice(0, 12);
    onPublish(snapshot);
    published++;
  }
  return { received, applied, published };
}
