// Harness: run v3 main script in Node with a fake DOM, then exercise v3 helpers.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const base = '/home/hatch/workspace/projects/configurador-mt';
const html = fs.readFileSync(path.join(base, 'configurador-app/www/index.html'), 'utf-8');
const scripts = [...html.matchAll(/<script[^>]*>(.*?)<\/script>/gs)].map(m => m[1]);
const main = scripts[scripts.length - 1];
const catalogo = JSON.parse(fs.readFileSync(path.join(base, 'catalogo.json'), 'utf-8'));

class FakeEl {
  constructor() {
    this.style = {}; this.dataset = {}; this._html = ''; this.textContent = ''; this.value = '';
    this.classList = { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false };
  }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = v; }
  querySelector() { return new FakeEl(); }
  querySelectorAll() { return []; }
  addEventListener() {}
  appendChild() {}
  remove() {}
  focus() {}
  scrollIntoView() {}
  getContext() { return null; }
}
const store = new Map();
const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval, process,
  requestAnimationFrame: (cb) => setTimeout(cb, 0),
  AbortController,
  URL, Blob,
  devicePixelRatio: 1,
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  fetch: async (url) => {
    if (String(url) === 'catalogo.json') return { ok: true, status: 200, json: async () => catalogo };
    throw new Error('fetch stub: ' + url);
  },
};
sandbox.window = sandbox;
sandbox.document = {
  body: new FakeEl(),
  documentElement: new FakeEl(),
  addEventListener: () => {},
  removeEventListener: () => {},
  getElementById: () => new FakeEl(),
  querySelector: () => new FakeEl(),
  querySelectorAll: () => [],
  createElement: () => new FakeEl(),
};
sandbox.addEventListener = () => {};
sandbox.navigator = { userAgent: 'node-test' };
vm.createContext(sandbox);
const testCode = `
(async () => {
  await new Promise(r => setTimeout(r, 800));
  const assert = (cond, msg) => { console.log((cond ? 'PASS' : 'FAIL') + ' — ' + msg); if (!cond) process.exitCode = 1; };
  assert(CATALOGO_FONTE === 'catalogo.json', 'catalogo.json carregado (CATALOGO_FONTE=' + CATALOGO_FONTE + ')');
  assert(Array.isArray(DATA) && DATA.length === 80, 'DATA tem 80 modelos após load');
  assert(DATA[0].codigo === 'CBMT1501AA', 'primeiro modelo é Hilgrid B1');
  state.tipo = 'Simplificado < 300kVA';
  state.tensaoNom = '7,2';
  state.columns = ['seccionadora', 'medicao', 'seccionadora-fusivel'];
  const b1 = DATA.find(r => r.modelo === 'B1' && r.familia === 'HILGRID');
  assert(prefixLen(b1) === 3, 'prefixLen B1 exato = 3, obtido ' + prefixLen(b1));
  const diagExact = diagnosticoHTML();
  console.log('  diag exato:', diagExact.replace(/<[^>]+>/g, ' '));
  assert(diagExact.includes('sequência completa'), 'diagnóstico exato diz sequência completa');
  state.columns = ['seccionadora', 'transicao', 'seccionadora-fusivel'];
  assert(prefixLen(b1) === 1, 'prefixLen B1 com erro na col 2 = 1, obtido ' + prefixLen(b1));
  const diagErr = diagnosticoHTML();
  console.log('  diag erro:', diagErr.replace(/<[^>]+>/g, ' '));
  assert(diagErr.includes('difere na coluna 2'), 'diagnóstico aponta divergência na coluna 2');
  state.tensaoOp = '12';
  const bloq = premBloqueios();
  console.log('  bloqueios:', bloq);
  assert(bloq.length >= 1 && bloq[0].includes('maior que a tensão nominal'), 'premBloqueios detecta operação > nominal');
  state.tensaoOp = '6,6';
  assert(premBloqueios().length === 0, 'premBloqueios vazio com premissas coerentes');
  const b5 = DATA.find(r => r.modelo === 'B5' && r.familia === 'HILGRID');
  const dup = codigoDuplicadoHTML(b5);
  console.log('  dup B5:', dup.replace(/<[^>]+>/g, ' '));
  assert(dup.includes('B6') && dup.includes('família + modelo'), 'aviso de código duplicado cita B6 e família+modelo');
  assert(codigoDuplicadoHTML(b1) === '', 'B1 (código único) não gera aviso');
  state.columns = ['seccionadora', 'medicao', 'seccionadora-fusivel'];
  state.tensaoNom = '12';
  state.pdfMeta = { cliente: 'Teste Cliente', responsavel: 'Resp', obs: 'obs' };
  saveState();
  await new Promise(r => setTimeout(r, 400));
  const savedRaw = localStorage.getItem('carmehil.configurador.v1');
  assert(!!savedRaw, 'saveState escreveu no localStorage');
  const saved = JSON.parse(savedRaw);
  assert(saved.state.columns.length === 3 && saved.state.pdfMeta.cliente === 'Teste Cliente', 'conteúdo salvo tem colunas e pdfMeta');
  assert(!('mediaOverrides' in saved.state), 'mediaOverrides fora do salvo');
  state.columns = []; state.pdfMeta = { cliente: '', responsavel: '', obs: '' };
  const ok = restoreState();
  assert(ok === true, 'restoreState retornou true');
  assert(state.columns.join(',') === 'seccionadora,medicao,seccionadora-fusivel', 'colunas restauradas');
  assert(state.pdfMeta.cliente === 'Teste Cliente', 'pdfMeta restaurado');
  clearState();
  assert(localStorage.getItem('carmehil.configurador.v1') == null, 'clearState remove a chave');
  showToast('teste');
  assert(true, 'showToast executou sem erro');
  console.log('harness done');
})();
`;
vm.runInContext(main + '\n' + testCode, sandbox, { filename: 'v3-main.js' });
