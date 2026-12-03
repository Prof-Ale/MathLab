/**
 * lib-carga-app.mjs
 * Carrega o script principal do index.html do MathLab fora do navegador (ambiente mínimo simulado) e devolve
 * os módulos (MODS) com os geradores de questões. É a mesma carga usada em testes-geradores.mjs; ficou aqui
 * para o testes-ptbr.mjs não repetir 100 linhas. Não modifica o app.
 *
 *   import { carregarApp } from './lib-carga-app.mjs';
 *   const { MODS, semear } = carregarApp({ html: 'index.html', semente: 20261017 });
 */
import { readFileSync } from 'node:fs';

export function carregarApp({ html: HTML, semente: SEMENTE = 20261017 }) {
  // ---- 1. Sorteio com semente (para reproduzir falhas) ------------------------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const semear = chave => { Math.random = mulberry32((SEMENTE ^ hash(chave)) >>> 0); };

  // ---- 2. Ambiente mínimo para rodar o script do app sem navegador ------------
  const noop = () => {};
  function definir(nome, valor) {
    try { Object.defineProperty(globalThis, nome, { value: valor, writable: true, configurable: true }); } catch {}
  }
  const fakeEl = new Proxy(function () {}, {
    get: (t, p) => {
      if (p === 'style' || p === 'classList' || p === 'dataset') return fakeEl;
      if (p === 'children') return [];
      if (p === 'value' || p === 'textContent' || p === 'innerHTML') return '';
      if (p === Symbol.toPrimitive) return () => '';
      return fakeEl;
    },
    set: () => true, apply: () => fakeEl, construct: () => fakeEl
  });
  definir('window', globalThis);
  definir('document', {
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    createElement: () => fakeEl, body: fakeEl, head: fakeEl,
    documentElement: { style: { setProperty: noop } }, addEventListener: noop, removeEventListener: noop
  });
  definir('localStorage', { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } });
  for (const n of ['addEventListener', 'removeEventListener', 'alert']) definir(n, noop);
  definir('devicePixelRatio', 1);
  definir('getComputedStyle', () => ({ getPropertyValue: () => '' }));
  for (const n of ['speechSynthesis', 'AudioContext', 'webkitAudioContext']) definir(n, undefined);
  definir('SpeechSynthesisUtterance', class {});
  definir('location', { protocol: 'file:', href: 'file:///test', search: '' });
  definir('confirm', () => false);
  definir('prompt', () => null);
  definir('fetch', () => Promise.reject(new Error('sem rede nos testes')));
  definir('setTimeout', fn => { try { if (typeof fn === 'function') fn(); } catch {} return 0; });
  definir('setInterval', () => 0);
  definir('clearInterval', noop);
  definir('clearTimeout', noop);
  definir('requestAnimationFrame', noop);
  definir('Blob', class {});
  definir('URL', { createObjectURL: () => '', revokeObjectURL: noop });
  try {
    Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: noop }, userAgent: 'node-test' }, configurable: true });
  } catch {}

  // ---- 3. Carrega o script principal ------------------------------------------
  const html = readFileSync(HTML, 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  if (!scripts.length) throw new Error('Nenhum <script> encontrado no HTML.');
  let codigo = scripts.reduce((a, b) => (a.length > b.length ? a : b));

  // Remove as chamadas finais que dependem da interface. Avisa se alguma não foi encontrada.
  const AVISOS_CARGA = [];
  const tirar = (re, nome) => { if (re.test(codigo)) codigo = codigo.replace(re, ''); else AVISOS_CARGA.push(nome); };
  tirar(/^\s*save\(\);\s*$/m, 'save();');
  tirar(/^\s*stats\(\);\s*home\(\);\s*ui\(\);\s*$/m, 'stats(); home(); ui();');
  codigo = codigo.replace(/^\s*if\s*\(S\.tema\)\s*tema\(S\.tema\);\s*$/m, '');
  codigo = codigo.replace(/^\s*if\s*\(S\.fs\)\s*\{[^}]*\}\s*$/m, '');

  semear('carga');
  let ctx;
  try {
    ctx = new Function(`
      ${codigo}
      return {
        MODS: typeof MODS !== 'undefined' ? MODS : null,
        setLocked: typeof locked !== 'undefined' ? (v => { locked = v; }) : null
      };
    `)();
  } catch (e) {
    throw new Error('Falha ao executar o script principal: ' + e.message, { cause: e });
  }
  if (!Array.isArray(ctx.MODS) || !ctx.MODS.length) throw new Error('MODS não encontrado.');


  return { MODS: ctx.MODS, semear, avisosCarga: AVISOS_CARGA };
}
