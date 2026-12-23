// Copia de prueba: su memoria va aparte y se borra al cerrar. Nunca lee ni escribe la partida real.
window.PRUEBA_31 = true;
(() => {
  const m = new Map();
  const s = { getItem: k => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } };
  Object.defineProperty(window, 'localStorage', { value: s, configurable: true });
})();
